-- Users without a role get the default one before the column requires it
UPDATE "users" SET "role" = 'DELIVERY_PERSON' WHERE "role" IS NULL;

-- AlterTable
ALTER TABLE "orders_attachments" ADD COLUMN     "uploader_id" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "session_version" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "role" SET NOT NULL;

-- CreateIndex
CREATE INDEX "orders_delivery_person_id_idx" ON "orders"("delivery_person_id");

-- CreateIndex
CREATE INDEX "orders_receiver_id_idx" ON "orders"("receiver_id");

-- CreateIndex
CREATE INDEX "orders_current_location_id_idx" ON "orders"("current_location_id");

-- CreateIndex
CREATE INDEX "orders_currentStatusCode_idx" ON "orders"("currentStatusCode");

-- CreateIndex
CREATE INDEX "orders_attachments_order_status_id_idx" ON "orders_attachments"("order_status_id");

-- CreateIndex
CREATE INDEX "orders_statuses_order_id_idx" ON "orders_statuses"("order_id");

-- AddForeignKey
ALTER TABLE "orders_attachments" ADD CONSTRAINT "orders_attachments_uploader_id_fkey" FOREIGN KEY ("uploader_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

