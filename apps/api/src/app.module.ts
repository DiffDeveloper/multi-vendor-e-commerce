import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { RbacGuard } from "./common/guards/rbac.guard";
import { PrismaModule } from "./common/db/prisma.module";
import { AdminModule } from "./modules/admin/admin.module";
import { AuditLogsModule } from "./modules/audit-logs/audit-logs.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { CartsModule } from "./modules/carts/carts.module";
import { InventoryModule } from "./modules/inventory/inventory.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { OrdersModule } from "./modules/orders/orders.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { UsersModule } from "./modules/users/users.module";
import { VendorsModule } from "./modules/vendors/vendors.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    VendorsModule,
    CatalogModule,
    InventoryModule,
    CartsModule,
    OrdersModule,
    PaymentsModule,
    ReviewsModule,
    NotificationsModule,
    AuditLogsModule,
    AdminModule
  ],
  providers: [RbacGuard]
})
export class AppModule {}
