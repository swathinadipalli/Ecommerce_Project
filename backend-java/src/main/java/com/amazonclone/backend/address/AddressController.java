package com.amazonclone.backend.address;

import com.amazonclone.backend.address.AddressDtos.AddressDto;
import com.amazonclone.backend.address.AddressDtos.AddressRequest;
import com.amazonclone.backend.common.NotFoundException;
import com.amazonclone.backend.security.CurrentUser;
import com.amazonclone.backend.user.User;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** The customer's address book. One address is always marked as the default. */
@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final AddressRepository addressRepository;
    private final CurrentUser currentUser;

    public AddressController(AddressRepository addressRepository, CurrentUser currentUser) {
        this.addressRepository = addressRepository;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<AddressDto> list(Authentication auth) {
        User user = currentUser.get(auth);
        return addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(user.getId())
                .stream().map(AddressDto::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AddressDto create(@Valid @RequestBody AddressRequest req, Authentication auth) {
        User user = currentUser.get(auth);
        Address address = new Address();
        address.setUser(user);
        apply(address, req);
        // The first address a customer saves becomes their default automatically.
        boolean makeDefault = req.defaultAddress() || addressRepository.countByUserId(user.getId()) == 0;
        if (makeDefault) {
            addressRepository.clearDefaultFor(user.getId());
        }
        address.setDefaultAddress(makeDefault);
        return AddressDto.from(addressRepository.save(address));
    }

    @PutMapping("/{id}")
    @Transactional
    public AddressDto update(@PathVariable Long id, @Valid @RequestBody AddressRequest req, Authentication auth) {
        User user = currentUser.get(auth);
        Address address = find(id, user.getId());
        apply(address, req);
        if (req.defaultAddress() && !address.isDefaultAddress()) {
            addressRepository.clearDefaultFor(user.getId());
            address.setDefaultAddress(true);
        }
        return AddressDto.from(addressRepository.save(address));
    }

    @PatchMapping("/{id}/default")
    @Transactional
    public AddressDto makeDefault(@PathVariable Long id, Authentication auth) {
        User user = currentUser.get(auth);
        Address address = find(id, user.getId());
        addressRepository.clearDefaultFor(user.getId());
        address.setDefaultAddress(true);
        return AddressDto.from(addressRepository.save(address));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id, Authentication auth) {
        User user = currentUser.get(auth);
        Address address = find(id, user.getId());
        boolean wasDefault = address.isDefaultAddress();
        addressRepository.delete(address);
        // Promote another address so the customer always has a default.
        if (wasDefault) {
            addressRepository.findByUserIdOrderByDefaultAddressDescIdAsc(user.getId()).stream()
                    .findFirst()
                    .ifPresent(next -> {
                        next.setDefaultAddress(true);
                        addressRepository.save(next);
                    });
        }
    }

    private Address find(Long id, Long userId) {
        return addressRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new NotFoundException("Address not found"));
    }

    private void apply(Address a, AddressRequest req) {
        a.setFullName(req.fullName().trim());
        a.setPhone(req.phone().trim());
        a.setLine1(req.line1().trim());
        a.setLine2(req.line2() == null || req.line2().isBlank() ? null : req.line2().trim());
        a.setCity(req.city().trim());
        a.setState(req.state().trim());
        a.setPostalCode(req.postalCode().trim());
        a.setCountry(req.country().trim());
        a.setDeliveryNote(req.deliveryNote() == null || req.deliveryNote().isBlank() ? null : req.deliveryNote().trim());
        a.setType(req.type() == null ? Address.AddressType.HOME : req.type());
    }
}
