import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { AuthUser } from "../../../common/types/auth-user.type";
import { CreateProductDto } from "../dto/create-product.dto";
import { CreateProductImageDto } from "../dto/create-product-image.dto";
import { CreateVariantDto } from "../dto/create-variant.dto";
import { ReorderProductImagesDto } from "../dto/reorder-product-images.dto";
import { UpdateProductDto } from "../dto/update-product.dto";
import { UpdateVariantDto } from "../dto/update-variant.dto";
import { CatalogService } from "../services/catalog.service";

@Controller("catalog")
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get("products")
  listProducts() {
    return this.catalogService.listPublicProducts();
  }

  @Get("products/:productId")
  getProductById(@Param("productId") productId: string) {
    return this.catalogService.getPublicProductById(productId);
  }

  @UseGuards(JwtAuthGuard)
  @Get("vendors/:vendorId/products")
  listVendorProducts(
    @Param("vendorId") vendorId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.listVendorProducts(vendorId, user);
  }

  @UseGuards(JwtAuthGuard)
  @Get("vendors/:vendorId/products/:productId")
  getVendorProductById(
    @Param("vendorId") vendorId: string,
    @Param("productId") productId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.getVendorProductById(vendorId, productId, user);
  }

  @UseGuards(JwtAuthGuard)
  @Post("products")
  createProduct(@Body() body: CreateProductDto, @CurrentUser() user: AuthUser) {
    return this.catalogService.createProduct(body, user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch("products/:productId")
  updateProduct(
    @Param("productId") productId: string,
    @Body() body: UpdateProductDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.updateProduct(productId, body, user);
  }

  @UseGuards(JwtAuthGuard)
  @Post("products/:productId/images")
  createProductImage(
    @Param("productId") productId: string,
    @Body() body: CreateProductImageDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.createProductImage(productId, body, user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch("products/:productId/images/reorder")
  reorderProductImages(
    @Param("productId") productId: string,
    @Body() body: ReorderProductImagesDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.reorderProductImages(productId, body, user);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("products/:productId/images/:imageId")
  deleteProductImage(
    @Param("productId") productId: string,
    @Param("imageId") imageId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.deleteProductImage(productId, imageId, user);
  }

  @UseGuards(JwtAuthGuard)
  @Post("products/:productId/variants")
  createVariant(
    @Param("productId") productId: string,
    @Body() body: CreateVariantDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.createVariant(productId, body, user);
  }

  @UseGuards(JwtAuthGuard)
  @Patch("variants/:variantId")
  updateVariant(
    @Param("variantId") variantId: string,
    @Body() body: UpdateVariantDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.catalogService.updateVariant(variantId, body, user);
  }
}
