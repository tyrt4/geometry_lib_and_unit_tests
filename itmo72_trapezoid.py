"""Area of a trapezoid from its bases and height."""


def trapezoid_area(a, b, h):
    """Return area for non-negative dimensions."""
    if a < 0 or b < 0 or h < 0:
        raise ValueError("Dimensions must be non-negative")
    return (a + b) * h / 2
