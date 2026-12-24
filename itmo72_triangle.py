"""Approved ITMO geometry example."""


def triangle_area(base, height):
    if base < 0 or height < 0:
        raise ValueError("Dimensions must be non-negative")
    return base * height / 2
