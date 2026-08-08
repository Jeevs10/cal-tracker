import { db } from "@/lib/db";
import { achievementDefinitions } from "@/lib/db/schema";
import { ACHIEVEMENT_DEFINITIONS } from "@/lib/achievements/definitions";

async function main() {
  for (const def of ACHIEVEMENT_DEFINITIONS) {
    await db
      .insert(achievementDefinitions)
      .values(def)
      .onConflictDoUpdate({
        target: achievementDefinitions.id,
        set: {
          category: def.category,
          name: def.name,
          description: def.description,
          icon: def.icon,
          criteria: def.criteria,
          sortOrder: def.sortOrder,
        },
      });
  }

  console.log(`Seeded ${ACHIEVEMENT_DEFINITIONS.length} achievement definitions.`);
  process.exit(0);
}

main();
