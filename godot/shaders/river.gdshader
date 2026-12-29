shader_type spatial;
render_mode unshaded, cull_back;

// The muddy Solimões joins the tea-coloured Negro from the south. The surface
// is one fragment shader: procedural ripples, sky and sun reflection cues,
// current streaks, foam along the confluence seam, and the boat's hull wash.
// No textures, so the compatibility renderer and phones stay cheap.
uniform vec3 deep_color : source_color = vec3(0.035, 0.105, 0.095);
uniform vec3 shallow_color : source_color = vec3(0.10, 0.23, 0.20);
uniform vec3 sky_color : source_color = vec3(0.43, 0.62, 0.68);
uniform vec3 mud_color : source_color = vec3(0.50, 0.30, 0.145);
uniform vec3 mud_shallow : source_color = vec3(0.66, 0.45, 0.24);
uniform vec3 foam_color : source_color = vec3(0.82, 0.88, 0.84);
uniform vec2 meeting;
uniform vec2 boat_position;
uniform float boat_heading;
uniform float boat_speed;

varying vec3 world_position;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
	vec2 cell = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
		mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void vertex() {
	world_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = world_position.xz;
	float camera_distance = distance(CAMERA_POSITION_WORLD, world_position);
	// Fine detail fades out before it can shimmer at a distance.
	float near = 1.0 - smoothstep(18.0, 85.0, camera_distance);
	float mid = 1.0 - smoothstep(70.0, 190.0, camera_distance);

	// Three crossing wave trains give a moving ripple normal.
	float t = TIME;
	vec2 grad = vec2(0.0);
	grad += vec2(0.82, 0.31) * cos(dot(p, vec2(0.82, 0.31)) * 0.85 + t * 1.15) * 0.55;
	grad += vec2(-0.36, 0.93) * cos(dot(p, vec2(-0.36, 0.93)) * 1.45 - t * 0.9) * 0.34;
	grad += vec2(0.97, -0.24) * cos(dot(p, vec2(0.97, -0.24)) * 2.6 + t * 1.7) * 0.16 * near;
	vec3 normal = normalize(vec3(grad.x * 0.16, 1.0, grad.y * 0.16));

	// Slow patches and current streaks stretched along the flow.
	float patches = noise(p * 0.055 + vec2(t * 0.018, 0.0));
	patches = patches * 0.65 + noise(p * 0.16 - vec2(t * 0.03, 0.0)) * 0.35;
	float streaks = noise(vec2(p.x * 0.045 - t * 0.10, p.y * 0.62));
	streaks *= noise(vec2(p.x * 0.11 - t * 0.16, p.y * 1.35 + 7.0));

	// The two-colour boundary, with a soft seam and drifting foam flecks.
	float seam = meeting.y + max(0.0, meeting.x - p.x) * 1.12;
	seam += sin(p.x * 0.055 + t * 0.35) * 2.2 + sin(p.x * 0.23) * 0.9;
	float solimoes = smoothstep(-0.9, 1.1, p.y - seam);
	vec3 water = mix(
		mix(deep_color, shallow_color, clamp(patches * 0.85 + streaks * 0.35, 0.0, 1.0)),
		mix(mud_color, mud_shallow, clamp(patches * 0.8 + streaks * 0.3, 0.0, 1.0)),
		solimoes
	);

	// Sky reflection strengthens at grazing angles; ripples break it up.
	vec3 to_eye = normalize(CAMERA_POSITION_WORLD - world_position);
	float fresnel = pow(1.0 - clamp(to_eye.y, 0.0, 1.0), 2.2);
	float reflection = clamp(
		0.16 + fresnel * 0.62 + (patches - 0.5) * 0.10 + streaks * 0.10, 0.0, 0.82
	);
	vec3 color = mix(water, sky_color, reflection * mix(0.72, 1.0, solimoes));

	// Sun glints on the ripple normal, plus sparse sparkle near the camera.
	vec3 sun_direction = normalize(vec3(-0.42, 0.78, -0.34));
	vec3 reflected = reflect(-to_eye, normal);
	float glint = pow(max(dot(reflected, sun_direction), 0.0), 72.0);
	float sparkle = smoothstep(0.78, 0.97, noise(p * 2.4 + vec2(t * 0.7, -t * 0.5)));
	color += vec3(1.0, 0.93, 0.78) * (glint * 0.55 * mid + sparkle * 0.055 * near);

	float seam_foam = (1.0 - smoothstep(0.25, 1.5, abs(p.y - seam)))
		* smoothstep(0.58, 0.9, noise(vec2(p.x * 0.55 - t * 0.25, p.y * 0.8)))
		* step(meeting.x - 90.0, p.x);
	color = mix(color, foam_color, seam_foam * 0.35 * mid);

	// Hull interaction in boat-local coordinates: a quiet ring at rest, a
	// broken bow wave and stern churn under way, and a faint reflected band.
	vec2 rel = p - boat_position;
	vec2 forward = vec2(sin(boat_heading), cos(boat_heading));
	vec2 side = vec2(forward.y, -forward.x);
	vec2 local = vec2(dot(rel, forward), dot(rel, side));
	float ellipse = length(vec2(local.x / 11.6, local.y / 3.0));
	float ring = (1.0 - smoothstep(0.03, 0.16, abs(ellipse - 1.0)))
		* (0.20 + boat_speed * 0.45);
	float reflected_hull = (1.0 - smoothstep(0.9, 1.22, ellipse))
		* smoothstep(0.72, 0.98, ellipse);
	color = mix(color, vec3(0.55, 0.66, 0.68), reflected_hull * 0.16);

	float behind_bow = 10.6 - local.x;
	float bow_line = abs(abs(local.y) - (0.55 + behind_bow * 0.34));
	float bow_wave = (1.0 - smoothstep(0.12, 0.55 + behind_bow * 0.05, bow_line))
		* smoothstep(-1.0, 2.0, behind_bow)
		* (1.0 - smoothstep(14.0, 26.0, behind_bow))
		* smoothstep(0.35, 0.85, noise(vec2(local.x * 1.15 - t * 2.4, local.y * 1.6)));
	float behind_stern = -10.8 - local.x;
	float churn_width = 1.0 + behind_stern * 0.30;
	float churn = step(0.0, behind_stern)
		* (1.0 - smoothstep(10.0, 24.0, behind_stern))
		* (1.0 - smoothstep(churn_width * 0.55, churn_width, abs(local.y)))
		* smoothstep(0.38, 0.9, noise(vec2(local.x * 1.5 - t * 3.2, local.y * 2.1)));
	float side_wash = (1.0 - smoothstep(0.08, 0.5, abs(abs(local.y) - 2.55)))
		* smoothstep(-11.0, -7.0, local.x) * (1.0 - smoothstep(6.0, 10.5, local.x))
		* smoothstep(0.45, 0.9, noise(vec2(local.x * 1.8 - t * 2.8, local.y * 2.6)));
	float wash = clamp(
		ring + (bow_wave * 0.75 + churn * 0.85 + side_wash * 0.55) * boat_speed,
		0.0, 0.85
	);
	color = mix(color, foam_color, wash * near);

	ALBEDO = color;
}
