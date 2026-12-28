class_name SignLabel
extends Label3D
## Painted text on a wall or board. Hidden beyond the detail distance.

const GROUP: StringName = &"detail"
const FONT_SIZE: int = 64
## Height of a capital letter at FONT_SIZE, in font pixels.
const CAPITAL: float = 46.0


static func create(
	frame: Transform3D, label_text: String, letter_height: float, color: Color = Palette.SIGN_TEXT
) -> SignLabel:
	var label: SignLabel = SignLabel.new()
	label.transform = frame
	label.text = label_text
	label.font_size = FONT_SIZE
	label.pixel_size = letter_height / CAPITAL
	label.outline_size = 0
	label.modulate = color
	label.double_sided = false
	label.line_spacing = -14.0
	label.add_to_group(GROUP)
	return label


## Width of the widest line in metres.
static func text_width(label_text: String, letter_height: float) -> float:
	var widest: float = 0.0
	for line: String in label_text.split("\n"):
		var size: Vector2 = ThemeDB.fallback_font.get_string_size(
			line, HORIZONTAL_ALIGNMENT_LEFT, -1, FONT_SIZE
		)
		widest = maxf(widest, size.x)
	return widest * letter_height / CAPITAL


## Board painted into `builder` plus its text, on a wall facing +z of `frame`.
## The letters shrink when the widest line does not fit.
static func board(
	builder: MeshBuilder, frame: Transform3D, label_text: String, size: Vector2,
	letter_height: float, color: Color = Palette.SIGN_GREEN
) -> SignLabel:
	var held: Transform3D = builder.frame
	builder.frame = frame
	var bottom: Vector3 = Vector3(0, -size.y / 2.0, 0)
	builder.box(bottom, Vector3(size.x, size.y, 0.12), Palette.GOLD, true)
	builder.panel(bottom + Vector3(0, 0.07, 0.07), size.x - 0.14, size.y - 0.14, color)
	builder.frame = held
	var room: float = size.x - 0.4
	var fitted: float = letter_height * minf(1.0, room / text_width(label_text, letter_height))
	return create(frame * Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.1)), label_text, fitted)
