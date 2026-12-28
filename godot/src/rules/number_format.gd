class_name NumberFormat
extends RefCounted
## Brazilian number formatting: decimal comma, dot between thousands.


static func decimal_br(value: float, max_fraction_digits: int = 2) -> String:
	if is_nan(value) or is_inf(value):
		return "0"
	var scale: int = roundi(pow(10.0, max_fraction_digits))
	var scaled: int = floori(absf(value) * scale + 0.5)
	@warning_ignore("integer_division")
	var units: int = scaled / scale
	var fraction: int = scaled % scale
	var text: String = _group_thousands(str(units))
	if fraction > 0:
		text += "," + str(fraction).pad_zeros(max_fraction_digits).rstrip("0")
	return "-" + text if value < 0.0 and scaled > 0 else text


## A whole number without separators, for values the maths keeps as float.
static func whole(value: float) -> String:
	return str(roundi(value))


static func _group_thousands(digits: String) -> String:
	var grouped: String = ""
	for i: int in digits.length():
		if i > 0 and (digits.length() - i) % 3 == 0:
			grouped += "."
		grouped += digits[i]
	return grouped
