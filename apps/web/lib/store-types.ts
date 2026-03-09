export type CatalogVariant = {
  id: string;
  sku: string;
  priceCents: string;
  currency: string;
  inventory: {
    stockOnHand: number;
    stockReserved: number;
    stockAvailable: number;
  };
};

export type CatalogProduct = {
  id: string;
  vendorId: string;
  title: string;
  description: string | null;
  createdAt: string;
  images: {
    id: string;
    url: string;
    sortOrder: number;
    createdAt: string;
  }[];
  variants: CatalogVariant[];
};

export type CartItem = {
  variantId: string;
  productTitle: string;
  vendorId: string;
  sku: string;
  qty: number;
  unitPriceCents: string;
  lineTotalCents: string;
};

export type CartResponse = {
  id: string;
  status: string;
  items: CartItem[];
  subtotalCents: string;
  currency: string;
};

export type OrderItem = {
  id: string;
  variantId: string;
  productTitle: string;
  sku: string;
  qty: number;
  unitPriceCents: string;
  lineTotalCents: string;
};

export type OrderGroup = {
  id: string;
  vendorId: string;
  fulfillmentStatus: string;
  shippingMethod: string | null;
  shippingAddress: Record<string, unknown> | null;
  subtotalCents: string;
  totalCents: string;
  items: OrderItem[];
};

export type OrderResponse = {
  id: string;
  userId: string;
  paymentStatus: string;
  placedAt: string;
  paidAt: string | null;
  subtotalCents: string;
  shippingCents: string;
  discountCents: string;
  totalCents: string;
  currency: string;
  groups: OrderGroup[];
};

export type CheckoutResponse = {
  order: OrderResponse;
  reservationExpiresAt: string;
};

export type PaymentIntentResponse = {
  orderId: string;
  paymentIntentId: string;
  clientSecret: string | null;
  amountCents: string;
  currency: string;
};

export type PaymentReconcileResponse = {
  orderId: string;
  paymentIntentId: string;
  paymentIntentStatus: string;
  paymentStatus: string;
  orderPaymentStatus: string;
};

export type VendorDashboardResponse = {
  vendorId: string;
  productCount: number;
  lowStockCount: number;
  pendingOrderCount: number;
  revenueCents: string;
  currency: string;
};

export type VendorProductResponse = {
  id: string;
  vendorId: string;
  title: string;
  description: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  variants: {
    id: string;
    sku: string;
    priceCents: string;
    currency: string;
    status: string;
    attributes: Record<string, unknown> | null;
    inventory: {
      stockOnHand: number;
      stockReserved: number;
      stockAvailable: number;
    };
  }[];
  images: {
    id: string;
    url: string;
    sortOrder: number;
    createdAt: string;
  }[];
};

export type VendorOrderGroupResponse = {
  id: string;
  orderId: string;
  vendorId: string;
  fulfillmentStatus: string;
  paymentStatus: string;
  placedAt: string;
  shippingMethod: string | null;
  shippingAddress: Record<string, unknown> | null;
  subtotalCents: string;
  totalCents: string;
  currency: string;
  items: OrderItem[];
};

export type AdminDashboardResponse = {
  pendingVendorReviews: number;
  draftProducts: number;
  webhookFailures: number;
  ordersToday: number;
};

export type AdminVendorResponse = {
  id: string;
  name: string;
  slug: string;
  status: string;
  rejectionReason: string | null;
  reapplyAvailableAt: string | null;
  createdAt: string;
  owner: {
    id: string;
    email: string;
    name: string;
  };
  productCount: number;
  memberCount: number;
  orderGroupCount: number;
};

export type VendorApplicationResponse = {
  id: string;
  name: string;
  slug: string;
  status: string;
  rejectionReason: string | null;
  reapplyAvailableAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AdminProductResponse = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  vendor: {
    id: string;
    name: string;
    slug: string;
    status: string;
  };
  variantCount: number;
};

export type AdminWebhookResponse = {
  id: string;
  stripeEventId: string;
  type: string;
  signatureVerified: boolean;
  processingStatus: string;
  processingError: string | null;
  receivedAt: string;
  processedAt: string | null;
};

export type AdminAuditLogResponse = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor: {
    id: string;
    email: string;
    name: string;
  } | null;
};

export type AuthMeResponse = {
  id: string;
  email: string;
  name: string;
  roles: string[];
};

export type UserAddressResponse = {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  district: string | null;
  city: string;
  province: string | null;
  postalCode: string;
  countryCode: string;
  formattedAddress: string;
  latitude: number | null;
  longitude: number | null;
  placeId: string | null;
  mapProvider: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};
