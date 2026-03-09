CREATE TABLE "user_addresses" (
  "id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "label" TEXT NOT NULL DEFAULT 'Home',
  "recipient_name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "line_1" TEXT NOT NULL,
  "line_2" TEXT,
  "district" TEXT,
  "city" TEXT NOT NULL,
  "province" TEXT,
  "postal_code" TEXT NOT NULL,
  "country_code" TEXT NOT NULL DEFAULT 'TH',
  "formatted_address" TEXT NOT NULL,
  "latitude" DOUBLE PRECISION,
  "longitude" DOUBLE PRECISION,
  "place_id" TEXT,
  "map_provider" TEXT,
  "is_default" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_addresses_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "user_addresses_user_id_is_default_idx" ON "user_addresses"("user_id", "is_default");
CREATE INDEX "user_addresses_user_id_created_at_idx" ON "user_addresses"("user_id", "created_at");

ALTER TABLE "user_addresses"
ADD CONSTRAINT "user_addresses_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
