"""Area of a parallelogram from its base and height."""


def parallelogram_area(base, height):
    """Return area for non-negative dimensions."""
    if base < 0 or height < 0:
        raise ValueError("Dimensions must be non-negative")
    return base * height
