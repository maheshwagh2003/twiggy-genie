from decimal import Decimal
from enum import Enum
from typing import Annotated

from pydantic import BeforeValidator, PlainSerializer


class Diet(str, Enum):
    veg = "veg"
    jain = "jain"
    eggetarian = "eggetarian"
    nonveg = "nonveg"


_DIET_ALIASES = {
    "vegetarian": "veg", "veg": "veg",
    "egg": "eggetarian", "eggetarian": "eggetarian", "ovo": "eggetarian",
    "jain": "jain",
    "nonveg": "nonveg", "non_veg": "nonveg", "non-veg": "nonveg", "non-vegetarian": "nonveg",
    "nonvegetarian": "nonveg",
}

_ALLERGEN_ALIASES = {
    "peanuts": "peanut", "tree_nuts": "tree_nut", "treenut": "tree_nut", "treenuts": "tree_nut",
    "eggs": "egg", "soya": "soy",
}

KNOWN_CITIES = {c.lower(): c for c in ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"]}


def _norm_diet(v):
    if isinstance(v, str):
        return _DIET_ALIASES.get(v.strip().lower(), v)
    return v


def _norm_allergens(v):
    if v is None:
        return []
    if not isinstance(v, (list, tuple)):
        raise ValueError("allergens must be a list of strings")
    out: list[str] = []
    for item in v:
        if not isinstance(item, str) or not item.strip():
            raise ValueError("allergens must be non-empty strings")
        a = item.strip().lower().replace(" ", "_").replace("-", "_")
        a = _ALLERGEN_ALIASES.get(a, a)
        if len(a) > 40:
            raise ValueError("allergen name too long")
        if a not in out:
            out.append(a)
    if len(out) > 20:
        raise ValueError("too many allergens")
    return out


def _norm_city(v):
    if isinstance(v, str):
        v = v.strip()
        return KNOWN_CITIES.get(v.lower(), v)
    return v


DietField = Annotated[Diet, BeforeValidator(_norm_diet)]
AllergenList = Annotated[list[str], BeforeValidator(_norm_allergens)]
CityField = Annotated[str, BeforeValidator(_norm_city)]

# Money is Decimal internally; JSON output is a plain number.
Money = Annotated[Decimal, PlainSerializer(lambda v: float(v), return_type=float, when_used="json")]