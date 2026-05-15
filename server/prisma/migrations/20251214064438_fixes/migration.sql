/*
  Warnings:

  - You are about to drop the column `invoicePdf` on the `Purchase` table. All the data in the column will be lost.
  - You are about to drop the column `invoiceId` on the `ServiceRequest` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "ServiceRequest" DROP CONSTRAINT "ServiceRequest_invoiceId_fkey";

-- DropIndex
DROP INDEX "ServiceRequest_invoiceId_key";

-- AlterTable
ALTER TABLE "Purchase" DROP COLUMN "invoicePdf";

-- AlterTable
ALTER TABLE "ServiceRequest" DROP COLUMN "invoiceId";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "partnerId" INTEGER;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
