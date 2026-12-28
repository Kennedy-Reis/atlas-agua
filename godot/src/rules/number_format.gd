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


## Math.round rounds ties toward positive infinity.
static func js_round(value: float) -> float:
	return floorf(value + 0.5)


## The market uses two fraction digits only when the price has cents.
static func brl(value: float) -> String:
	if not is_finite(value):
		return "R$ 0"
	var text: String = decimal_br(value)
	if absf(value - js_round(value)) > 0.001:
		var comma: int = text.find(",")
		if comma < 0:
			text += ",00"
		elif comma == text.length() - 2:
			text += "0"
	return "R$ " + text


static func meters(value: float) -> String:
	return decimal_br(value) + " m"


## Match toFixed for cargo weights, including decimal ties rounded by the
## initial binary multiplication. Splitting the operand recovers the sign of
## that multiplication's rounding error at the half-way boundary.
static func fixed_tenth(value: float) -> float:
	if not is_finite(value) or absf(value) >= 1.0e15:
		return value
	var absolute: float = absf(value)
	var scaled: float = absolute * 10.0
	var units: float = floorf(scaled)
	var round_up: bool = scaled - units >= 0.5
	if scaled - units == 0.5:
		var split: float = absolute * 134217729.0
		var high: float = split - (split - absolute)
		var low: float = absolute - high
		round_up = (high * 10.0 - scaled) + low * 10.0 >= 0.0
	return signf(value) * (units + (1.0 if round_up else 0.0)) / 10.0


## Interpolation of whole numbers and short decimals in the source challenges.
static func plain(value: Variant) -> String:
	var text: String = str(value)
	if value is float:
		var number: float = value
		text = text.trim_suffix(".0")
		if text.to_float() != number:
			# str() shortens fractional values. Keep extra digits when the source
			# interpolation exposes the actual floating-point result.
			for digits: int in range(1, 18):
				var candidate: String = String.num(number, digits)
				if candidate.to_float() == number:
					return candidate
	return text
