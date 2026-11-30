CREATE TYPE "Role" AS ENUM ('BUYER', 'SALES_EXECUTIVE', 'ADMIN');
CREATE TYPE "DesignStatus" AS ENUM ('DRAFT', 'CONFIRMED');
CREATE TYPE "PricingType" AS ENUM ('PER_SQFT', 'FIXED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'BUYER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE TABLE "Project" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "location" TEXT NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");

CREATE TABLE "Unit" (
  "id" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "configuration" TEXT NOT NULL,
  "areaSqFt" DOUBLE PRECISION NOT NULL,
  "basePricePaise" BIGINT NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Unit_projectId_idx" ON "Unit"("projectId");
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "Room" (
  "id" TEXT NOT NULL,
  "unitId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Room_unitId_idx" ON "Room"("unitId");
ALTER TABLE "Room" ADD CONSTRAINT "Room_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "Finish" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "colorHex" TEXT,
  "textureUrl" TEXT,
  "pricePaise" BIGINT NOT NULL,
  "pricingType" "PricingType" NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Finish_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Finish_category_active_idx" ON "Finish"("category", "active");

CREATE TABLE "Surface" (
  "id" TEXT NOT NULL,
  "roomId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slotKey" TEXT NOT NULL,
  "areaSqFt" DOUBLE PRECISION NOT NULL,
  "category" TEXT NOT NULL,
  "defaultFinishId" TEXT,
  CONSTRAINT "Surface_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Surface_roomId_slotKey_key" ON "Surface"("roomId", "slotKey");
ALTER TABLE "Surface" ADD CONSTRAINT "Surface_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Surface" ADD CONSTRAINT "Surface_defaultFinishId_fkey" FOREIGN KEY ("defaultFinishId") REFERENCES "Finish"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "SurfaceFinish" (
  "surfaceId" TEXT NOT NULL,
  "finishId" TEXT NOT NULL,
  CONSTRAINT "SurfaceFinish_pkey" PRIMARY KEY ("surfaceId", "finishId")
);
ALTER TABLE "SurfaceFinish" ADD CONSTRAINT "SurfaceFinish_surfaceId_fkey" FOREIGN KEY ("surfaceId") REFERENCES "Surface"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SurfaceFinish" ADD CONSTRAINT "SurfaceFinish_finishId_fkey" FOREIGN KEY ("finishId") REFERENCES "Finish"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "Design" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "unitId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "status" "DesignStatus" NOT NULL DEFAULT 'DRAFT',
  "totalUpgradePaise" BIGINT NOT NULL DEFAULT 0,
  "basePriceSnapshotPaise" BIGINT NOT NULL DEFAULT 0,
  "shareTokenHash" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Design_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Design_shareTokenHash_key" ON "Design"("shareTokenHash");
CREATE INDEX "Design_userId_updatedAt_idx" ON "Design"("userId", "updatedAt");
ALTER TABLE "Design" ADD CONSTRAINT "Design_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Design" ADD CONSTRAINT "Design_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "DesignSelection" (
  "id" TEXT NOT NULL,
  "designId" TEXT NOT NULL,
  "surfaceId" TEXT NOT NULL,
  "finishId" TEXT NOT NULL,
  "priceSnapshotPaise" BIGINT NOT NULL,
  CONSTRAINT "DesignSelection_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DesignSelection_designId_surfaceId_key" ON "DesignSelection"("designId", "surfaceId");
ALTER TABLE "DesignSelection" ADD CONSTRAINT "DesignSelection_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DesignSelection" ADD CONSTRAINT "DesignSelection_surfaceId_fkey" FOREIGN KEY ("surfaceId") REFERENCES "Surface"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DesignSelection" ADD CONSTRAINT "DesignSelection_finishId_fkey" FOREIGN KEY ("finishId") REFERENCES "Finish"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "actorId" TEXT,
  "action" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

CREATE TABLE "SalesAssignment" (
  "id" TEXT NOT NULL,
  "salesId" TEXT NOT NULL,
  "buyerId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SalesAssignment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SalesAssignment_salesId_buyerId_key" ON "SalesAssignment"("salesId", "buyerId");
CREATE INDEX "SalesAssignment_buyerId_idx" ON "SalesAssignment"("buyerId");
ALTER TABLE "SalesAssignment" ADD CONSTRAINT "SalesAssignment_salesId_fkey" FOREIGN KEY ("salesId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SalesAssignment" ADD CONSTRAINT "SalesAssignment_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
