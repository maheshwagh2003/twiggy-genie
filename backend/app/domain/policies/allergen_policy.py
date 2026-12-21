from app.domain.policies.types import Violation

_ALIASES = {"peanuts": "peanut", "tree_nuts": "tree_nut", "treenut": "tree_nut",
            "treenuts": "tree_nut", "eggs": "egg", "soya": "soy"}


def normalize_allergen(a: str) -> str:
    a = a.strip().lower().replace(" ", "_").replace("-", "_")
    return _ALIASES.get(a, a)


def check_allergens(user_allergens, dish_allergens) -> Violation | None:
    wanted = {normalize_allergen(a) for a in (user_allergens or [])}
    if not wanted:
        return None  # no restriction, nothing to verify
    if not isinstance(dish_allergens, (list, tuple)):
        # restriction exists but the dish data is missing/unknown: FAIL CLOSED
        return Violation("allergen_unknown", "Allergen information is unavailable, so safety can't be verified")
    hits = sorted(wanted & {normalize_allergen(a) for a in dish_allergens})
    if hits:
        return Violation("allergen_violation", f"Contains {', '.join(hits)}")
    return None