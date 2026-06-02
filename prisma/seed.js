const prisma = require("../server/prismaClient");

async function main() {

    const create = await prisma.permission.upsert({
        where: { name: "CREATE" },
        update: {},
        create: { name: "CREATE" }
    });

    const read = await prisma.permission.upsert({
        where: { name: "READ" },
        update: {},
        create: { name: "READ" }
    });

    const update = await prisma.permission.upsert({
        where: { name: "UPDATE" },
        update: {},
        create: { name: "UPDATE" }
    });

    const del = await prisma.permission.upsert({
        where: { name: "DELETE" },
        update: {},
        create: { name: "DELETE" }
    });

    // Roles
    const admin = await prisma.role.upsert({
        where: { name: "admin" },
        update: {},
        create: { name: "admin" }
    });

    const user = await prisma.role.upsert({
        where: { name: "user" },
        update: {},
        create: { name: "user" }
    });


    for (const p of [create, read, update, del]) {
        await prisma.rolePermission.upsert({
            where: {
                roleId_permissionId: {
                    roleId: admin.id,
                    permissionId: p.id
                }
            },
            update: {},
            create: {
                roleId: admin.id,
                permissionId: p.id
            }
        });
    }

    for (const p of [read, create]) {
        await prisma.rolePermission.upsert({
            where: {
                roleId_permissionId: {
                    roleId: user.id,
                    permissionId: p.id
                }
            },
            update: {},
            create: {
                roleId: user.id,
                permissionId: p.id
            }
        });
    }

    console.log("Seeded!");
}

main();