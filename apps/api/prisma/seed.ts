import 'dotenv/config';
import { PrismaClient, Role, PricingType } from '@prisma/client';
import bcrypt from 'bcryptjs';
const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Demo@12345', 12);
  for (const [name, email, role] of [
    ['Demo Buyer', 'buyer@homestudio.test', Role.BUYER],
    ['Demo Sales', 'sales@homestudio.test', Role.SALES_EXECUTIVE],
    ['Demo Admin', 'admin@homestudio.test', Role.ADMIN],
  ] as const) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name, email, role, passwordHash },
    });
  }

  const buyer = await prisma.user.findUniqueOrThrow({ where: { email: 'buyer@homestudio.test' } });
  const sales = await prisma.user.findUniqueOrThrow({ where: { email: 'sales@homestudio.test' } });
  await prisma.salesAssignment.upsert({
    where: { salesId_buyerId: { salesId: sales.id, buyerId: buyer.id } },
    update: {},
    create: { salesId: sales.id, buyerId: buyer.id },
  });

  const project = await prisma.project.upsert({
    where: { slug: 'greenwood-residences' },
    update: {},
    create: {
      name: 'Greenwood Residences',
      slug: 'greenwood-residences',
      description: 'A sample residential project with 1 BHK, 2 BHK and 3 BHK interactive 3D apartments.',
      location: 'Mumbai, Maharashtra',
      published: true,
    },
  });

  const finishes = [
    // FLOOR
    { id: 'seed-floor-standard', name: 'Standard Ceramic', category: 'FLOOR', colorHex: '#c9bda8', pricePaise: 6000n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-oak', name: 'Engineered Wood', category: 'FLOOR', colorHex: '#9b6b45', pricePaise: 15000n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-marble', name: 'Italian Marble', category: 'FLOOR', colorHex: '#e5e0d8', pricePaise: 31000n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-granite', name: 'Granite', category: 'FLOOR', colorHex: '#77736d', pricePaise: 12000n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-honey-oak', name: 'Warm Honey Oak', category: 'FLOOR', colorHex: '#b98b56', pricePaise: 16500n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-walnut', name: 'Smoked Walnut', category: 'FLOOR', colorHex: '#5b402d', pricePaise: 18500n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-ash', name: 'Nordic Ash Wood', category: 'FLOOR', colorHex: '#d6c7b2', pricePaise: 15500n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-slate', name: 'Slate Charcoal Tile', category: 'FLOOR', colorHex: '#4b4e52', pricePaise: 13000n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-terrazzo', name: 'Terrazzo Ivory', category: 'FLOOR', colorHex: '#ebe5da', pricePaise: 19000n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-floor-terracotta', name: 'Terracotta Matte', category: 'FLOOR', colorHex: '#b86f52', pricePaise: 14000n, pricingType: PricingType.PER_SQFT },

    // WALL
    { id: 'seed-wall-standard', name: 'Standard Paint', category: 'WALL', colorHex: '#eee9dc', pricePaise: 0n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-premium', name: 'Premium Wall Paint', category: 'WALL', colorHex: '#aab6a0', pricePaise: 800n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-alabaster', name: 'Alabaster White', category: 'WALL', colorHex: '#f7f5f0', pricePaise: 600n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-linen', name: 'Warm Linen', category: 'WALL', colorHex: '#e6dccd', pricePaise: 700n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-greige', name: 'Greige Stone', category: 'WALL', colorHex: '#c8c0b4', pricePaise: 800n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-sage', name: 'Sage Mist', category: 'WALL', colorHex: '#9caf9c', pricePaise: 900n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-olive', name: 'Eucalyptus Olive', category: 'WALL', colorHex: '#6f806b', pricePaise: 950n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-terracotta', name: 'Dusty Terracotta', category: 'WALL', colorHex: '#c67d63', pricePaise: 950n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-blush', name: 'Blush Clay', category: 'WALL', colorHex: '#d9b3a3', pricePaise: 900n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-coastal', name: 'Coastal Slate Blue', category: 'WALL', colorHex: '#6c8496', pricePaise: 950n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-navy', name: 'Midnight Navy', category: 'WALL', colorHex: '#2c3e50', pricePaise: 1050n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-ochre', name: 'Muted Ochre', category: 'WALL', colorHex: '#cfa563', pricePaise: 950n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-lavender', name: 'Soft Lavender Grey', category: 'WALL', colorHex: '#b6b2be', pricePaise: 900n, pricingType: PricingType.PER_SQFT },
    { id: 'seed-wall-charcoal', name: 'Charcoal Accent', category: 'WALL', colorHex: '#3b3d40', pricePaise: 1050n, pricingType: PricingType.PER_SQFT },

    // CABINET
    { id: 'seed-cabinet-laminate', name: 'Laminate Cabinets', category: 'CABINET', colorHex: '#b8875c', pricePaise: 9000000n, pricingType: PricingType.FIXED },
    { id: 'seed-cabinet-acrylic', name: 'Acrylic Cabinets', category: 'CABINET', colorHex: '#eee9dc', pricePaise: 12500000n, pricingType: PricingType.FIXED },
    { id: 'seed-cabinet-sage', name: 'Matte Sage Cabinets', category: 'CABINET', colorHex: '#7d907b', pricePaise: 12000000n, pricingType: PricingType.FIXED },
    { id: 'seed-cabinet-walnut', name: 'Espresso Walnut', category: 'CABINET', colorHex: '#4e3729', pricePaise: 11800000n, pricingType: PricingType.FIXED },
    { id: 'seed-cabinet-navy', name: 'Midnight Blue Matte', category: 'CABINET', colorHex: '#283a4d', pricePaise: 12800000n, pricingType: PricingType.FIXED },
    { id: 'seed-cabinet-charcoal', name: 'Charcoal Matte', category: 'CABINET', colorHex: '#383a3d', pricePaise: 12600000n, pricingType: PricingType.FIXED },
    { id: 'seed-cabinet-taupe', name: 'Cashmere Taupe', category: 'CABINET', colorHex: '#c7bcb0', pricePaise: 11500000n, pricingType: PricingType.FIXED },
    { id: 'seed-cabinet-oak', name: 'Natural White Oak', category: 'CABINET', colorHex: '#cca87e', pricePaise: 11200000n, pricingType: PricingType.FIXED },

    // COUNTERTOP
    { id: 'seed-top-granite', name: 'Granite Countertop', category: 'COUNTERTOP', colorHex: '#55565a', pricePaise: 1800000n, pricingType: PricingType.FIXED },
    { id: 'seed-top-quartz', name: 'Quartz Countertop', category: 'COUNTERTOP', colorHex: '#e5e0d8', pricePaise: 3800000n, pricingType: PricingType.FIXED },
    { id: 'seed-top-calacatta', name: 'Calacatta Gold Marble', category: 'COUNTERTOP', colorHex: '#f3efe6', pricePaise: 4600000n, pricingType: PricingType.FIXED },
    { id: 'seed-top-nero', name: 'Nero Marquina Black', category: 'COUNTERTOP', colorHex: '#232426', pricePaise: 4200000n, pricingType: PricingType.FIXED },
    { id: 'seed-top-travertine', name: 'Warm Travertine', category: 'COUNTERTOP', colorHex: '#cfc2ae', pricePaise: 3900000n, pricingType: PricingType.FIXED },
    { id: 'seed-top-emerald', name: 'Emerald Quartzite', category: 'COUNTERTOP', colorHex: '#486357', pricePaise: 4800000n, pricingType: PricingType.FIXED },

    // BACKSPLASH
    { id: 'seed-splash-ceramic', name: 'Ceramic Backsplash', category: 'BACKSPLASH', colorHex: '#e5e0d8', pricePaise: 1000000n, pricingType: PricingType.FIXED },
    { id: 'seed-splash-stone', name: 'Stone Backsplash', category: 'BACKSPLASH', colorHex: '#77736d', pricePaise: 1600000n, pricingType: PricingType.FIXED },
    { id: 'seed-splash-sage', name: 'Sage Subway Tile', category: 'BACKSPLASH', colorHex: '#93a895', pricePaise: 1500000n, pricingType: PricingType.FIXED },
    { id: 'seed-splash-terrazzo', name: 'Terrazzo Splash', category: 'BACKSPLASH', colorHex: '#ddd6ca', pricePaise: 1750000n, pricingType: PricingType.FIXED },
    { id: 'seed-splash-charcoal', name: 'Matte Charcoal Tile', category: 'BACKSPLASH', colorHex: '#3f4246', pricePaise: 1650000n, pricingType: PricingType.FIXED },
    { id: 'seed-splash-sand', name: 'Warm Sand Mosaic', category: 'BACKSPLASH', colorHex: '#ccb89d', pricePaise: 1550000n, pricingType: PricingType.FIXED },
    { id: 'seed-splash-blue', name: 'Powder Blue Ceramic', category: 'BACKSPLASH', colorHex: '#9db3c2', pricePaise: 1500000n, pricingType: PricingType.FIXED },
  ];

  for (const finish of finishes) {
    await prisma.finish.upsert({ where: { id: finish.id }, update: finish, create: finish });
  }

  const defaults: Record<string, string> = {
    FLOOR: 'seed-floor-standard',
    WALL: 'seed-wall-standard',
    CABINET: 'seed-cabinet-laminate',
    COUNTERTOP: 'seed-top-granite',
    BACKSPLASH: 'seed-splash-ceramic',
  };

  const compatibleByCategory: Record<string, string[]> = {
    FLOOR: finishes.filter((f) => f.category === 'FLOOR').map((f) => f.id),
    WALL: finishes.filter((f) => f.category === 'WALL').map((f) => f.id),
    CABINET: finishes.filter((f) => f.category === 'CABINET').map((f) => f.id),
    COUNTERTOP: finishes.filter((f) => f.category === 'COUNTERTOP').map((f) => f.id),
    BACKSPLASH: finishes.filter((f) => f.category === 'BACKSPLASH').map((f) => f.id),
  };

  const unitSpecs = [
    {
      name: 'A-1002',
      configuration: '1 BHK',
      areaSqFt: 640,
      basePricePaise: 620000000n,
      rooms: [
        { id: 'living', name: 'Living Room', floor: ['floor_living', 200], wall: ['wall_living_north', 340] },
        { id: 'kitchen', name: 'Kitchen', floor: ['floor_kitchen', 105], wall: ['wall_kitchen_north', 220] },
        { id: 'bed1', name: 'Master Bedroom', floor: ['floor_bed1', 145], wall: ['wall_bed1_north', 300] },
        { id: 'bath', name: 'Bathroom', floor: ['floor_bath', 55], wall: ['wall_bath_north', 160] },
      ],
    },
    {
      name: 'A-1204',
      configuration: '2 BHK',
      areaSqFt: 980,
      basePricePaise: 950000000n,
      rooms: [
        { id: 'living', name: 'Living Room', floor: ['floor_living', 220], wall: ['wall_living_north', 380] },
        { id: 'kitchen', name: 'Kitchen', floor: ['floor_kitchen', 120], wall: ['wall_kitchen_north', 260] },
        { id: 'bed1', name: 'Master Bedroom', floor: ['floor_bed1', 140], wall: ['wall_bed1_north', 300] },
        { id: 'bed2', name: 'Bedroom 2', floor: ['floor_bed2', 140], wall: ['wall_bed2_north', 280] },
        { id: 'bath', name: 'Bathroom', floor: ['floor_bath', 55], wall: ['wall_bath_north', 160] },
      ],
    },
    {
      name: 'A-1801',
      configuration: '3 BHK',
      areaSqFt: 1380,
      basePricePaise: 1350000000n,
      rooms: [
        { id: 'living', name: 'Living Room', floor: ['floor_living', 310], wall: ['wall_living_north', 460] },
        { id: 'kitchen', name: 'Kitchen', floor: ['floor_kitchen', 160], wall: ['wall_kitchen_north', 300] },
        { id: 'bed1', name: 'Master Bedroom', floor: ['floor_bed1', 185], wall: ['wall_bed1_north', 340] },
        { id: 'bed2', name: 'Bedroom 2', floor: ['floor_bed2', 150], wall: ['wall_bed2_north', 300] },
        { id: 'bed3', name: 'Bedroom 3', floor: ['floor_bed3', 145], wall: ['wall_bed3_north', 290] },
        { id: 'bath', name: 'Bathroom', floor: ['floor_bath', 75], wall: ['wall_bath_north', 190] },
      ],
    },
  ] as const;

  for (const spec of unitSpecs) {
    const existing = await prisma.unit.findFirst({ where: { projectId: project.id, name: spec.name } });
    const unit = existing
      ? await prisma.unit.update({
          where: { id: existing.id },
          data: {
            configuration: spec.configuration,
            areaSqFt: spec.areaSqFt,
            basePricePaise: spec.basePricePaise,
            published: true,
          },
        })
      : await prisma.unit.create({
          data: {
            projectId: project.id,
            name: spec.name,
            configuration: spec.configuration,
            areaSqFt: spec.areaSqFt,
            basePricePaise: spec.basePricePaise,
            published: true,
          },
        });

    for (let i = 0; i < spec.rooms.length; i++) {
      const def = spec.rooms[i];
      const room =
        (await prisma.room.findFirst({ where: { unitId: unit.id, name: def.name } })) ??
        (await prisma.room.create({ data: { unitId: unit.id, name: def.name, sortOrder: i } }));

      const surfaceDefs: { slotKey: string; name: string; category: string; areaSqFt: number }[] = [
        { slotKey: def.floor[0], name: 'Floor', category: 'FLOOR', areaSqFt: def.floor[1] },
        { slotKey: def.wall[0], name: 'Walls', category: 'WALL', areaSqFt: def.wall[1] },
      ];
      if (def.id === 'kitchen') {
        surfaceDefs.push(
          { slotKey: 'cab_kitchen_base', name: 'Kitchen Cabinets', category: 'CABINET', areaSqFt: 1 },
          { slotKey: 'top_kitchen', name: 'Kitchen Countertop', category: 'COUNTERTOP', areaSqFt: 1 },
          { slotKey: 'splash_kitchen', name: 'Kitchen Backsplash', category: 'BACKSPLASH', areaSqFt: 1 }
        );
      }

      for (const item of surfaceDefs) {
        const surface = await prisma.surface.upsert({
          where: { roomId_slotKey: { roomId: room.id, slotKey: item.slotKey } },
          update: {
            name: item.name,
            category: item.category,
            areaSqFt: item.areaSqFt,
            defaultFinishId: defaults[item.category],
          },
          create: {
            roomId: room.id,
            name: item.name,
            slotKey: item.slotKey,
            areaSqFt: item.areaSqFt,
            category: item.category,
            defaultFinishId: defaults[item.category],
          },
        });

        for (const finishId of compatibleByCategory[item.category]) {
          await prisma.surfaceFinish.upsert({
            where: { surfaceId_finishId: { surfaceId: surface.id, finishId } },
            update: {},
            create: { surfaceId: surface.id, finishId },
          });
        }
      }
    }
  }

  console.log(`Seed complete (${finishes.length} finishes, 3 units: 1 BHK / 2 BHK / 3 BHK). Local demo password: Demo@12345`);
}

main().finally(() => prisma.$disconnect());
