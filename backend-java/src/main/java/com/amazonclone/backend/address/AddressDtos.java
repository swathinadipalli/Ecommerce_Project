package com.amazonclone.backend.address;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AddressDtos {

    private AddressDtos() {
    }

    public record AddressRequest(
            @NotBlank(message = "Name is required") @Size(max = 120) String fullName,
            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[0-9+\\-()\\s]{7,20}$", message = "Enter a valid phone number") String phone,
            @NotBlank(message = "Address is required") @Size(max = 200) String line1,
            @Size(max = 200) String line2,
            @NotBlank(message = "City is required") String city,
            @NotBlank(message = "State is required") String state,
            @NotBlank(message = "Postal code is required")
            @Pattern(regexp = "^[A-Za-z0-9\\-\\s]{3,12}$", message = "Enter a valid postal code") String postalCode,
            @NotBlank(message = "Country is required") String country,
            @Size(max = 200) String deliveryNote,
            Address.AddressType type,
            boolean defaultAddress) {
    }

    public record AddressDto(
            Long id, String fullName, String phone, String line1, String line2,
            String city, String state, String postalCode, String country,
            String deliveryNote, Address.AddressType type, boolean defaultAddress) {

        public static AddressDto from(Address a) {
            return new AddressDto(a.getId(), a.getFullName(), a.getPhone(), a.getLine1(), a.getLine2(),
                    a.getCity(), a.getState(), a.getPostalCode(), a.getCountry(),
                    a.getDeliveryNote(), a.getType(), a.isDefaultAddress());
        }
    }
}
