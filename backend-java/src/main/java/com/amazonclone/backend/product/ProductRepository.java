package com.amazonclone.backend.product;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    @Query("select distinct p.category from Product p order by p.category")
    List<String> findDistinctCategories();

    @Query("select distinct p.brand from Product p where p.brand is not null order by p.brand")
    List<String> findDistinctBrands();

    @Query("select distinct p.brand from Product p where p.brand is not null and lower(p.category) = lower(:category) order by p.brand")
    List<String> findDistinctBrandsByCategory(@Param("category") String category);

    @Query("select p from Product p where p.category = :category and p.id <> :excludeId order by p.avgRating desc, p.ratingCount desc")
    List<Product> findRelated(@Param("category") String category, @Param("excludeId") Long excludeId, Pageable pageable);

    long countByStockLessThanEqual(int threshold);
}
