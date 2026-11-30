# 3D Model Contract

## Required format and budget

- GLB / glTF 2.0; one unit equals one metre; origin near the apartment entrance.
- Compressed file target: under 30 MB.
- Triangle target: under 250,000 (aim for 150,000).
- Use baked lighting where practical, PBR materials, and 1K textures by default.
- Use a simplified collision mesh named with the `collider_` prefix.

## Material slot names

| Surface | Required example | Category |
|---|---|---|
| Floor | `floor_living`, `floor_kitchen`, `floor_bed1`, `floor_bed2` | FLOOR |
| Wall | `wall_living_north`, `wall_bed1_north` | WALL |
| Cabinet | `cab_kitchen_base` | CABINET |
| Countertop | `top_kitchen` | COUNTERTOP |
| Backsplash | `splash_kitchen` | BACKSPLASH |
| Fixture | `fix_bath_faucet` | FIXTURE |
| Static | `static_ceiling` | Not customizable |
| Collision | `collider_walls` | Collision only |

Every customizable surface must have a unique name and a matching database `slotKey`. A model upload checker is not yet implemented; manually compare the GLB node/material names with seeded surface slots before publishing a real unit.

## Asset licensing

Record source, author, licence and attribution for every model, texture, HDRI and font. Use CC0 or a licence explicitly approved for commercial use. Avoid unlicensed builder plans and product textures.
