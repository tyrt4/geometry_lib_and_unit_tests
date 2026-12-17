"""ITMO 7.2: area from two non-negative diagonals."""


def rhombus_area(d1, d2):
    if d1 < 0 or d2 < 0:
        raise ValueError("Diagonals must be non-negative")
    return d1 * d2 / 2


if __name__ == "__main__":
    assert rhombus_area(6, 4) == 12
    assert rhombus_area(0, 4) == 0
    assert rhombus_area(1.5, 2) == 1.5
