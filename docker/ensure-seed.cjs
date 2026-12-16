const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

prisma.user
  .count()
  .then(async (count) => {
    console.log(count);
    await prisma.$disconnect();
    process.exit(count === 0 ? 10 : 0);
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect().catch(() => {});
    process.exit(1);
  });
