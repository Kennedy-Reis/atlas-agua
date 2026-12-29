shader_type spatial;
render_mode unshaded, cull_back;

// The muddy Solimões joins the tea-coloured Negro from the south.
uniform vec3 deep_color : source_color = vec3(0.075, 0.06, 0.05);
uniform vec3 shine_color : source_color = vec3(0.42, 0.45, 0.44);
uniform vec3 mud_color : source_color = vec3(0.59, 0.36, 0.17);
uniform vec3 mud_shine : source_color = vec3(0.75, 0.56, 0.34);
uniform vec2 meeting;

varying vec3 world_position;

void vertex() {
	world_position = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = world_position.xz;
	float slow = sin(p.x * 0.35 + TIME * 0.5) + sin(p.y * 0.6 - TIME * 0.7 + sin(p.x * 0.2));
	float fine = sin(p.x * 1.7 + p.y * 2.3 + TIME * 1.4 + slow) * sin(p.y * 3.1 - TIME * 1.1);
	vec3 to_eye = normalize(CAMERA_POSITION_WORLD - world_position);
	float grazing = pow(1.0 - clamp(to_eye.y, 0.0, 1.0), 3.0);
	// Glints fade with distance so that they never flicker.
	float near = 1.0 - smoothstep(8.0, 45.0, distance(CAMERA_POSITION_WORLD, world_position));
	float patches = smoothstep(0.1, 1.2, sin(p.x * 0.23 + TIME * 0.2) + sin(p.y * 0.31 + p.x * 0.11));
	float glint = smoothstep(0.55, 0.95, fine) * 0.3 * near * patches;
	float seam = meeting.y + max(0.0, meeting.x - p.x) * 1.12;
	seam += sin(p.x * 0.055 + TIME * 0.35) * 2.2 + sin(p.x * 0.23) * 0.9;
	float solimoes = smoothstep(-0.7, 0.8, p.y - seam);
	vec3 water = mix(deep_color, mud_color, solimoes);
	vec3 shine = mix(shine_color, mud_shine, solimoes);
	ALBEDO = mix(water, shine, clamp(grazing * 0.75 + slow * 0.02 + glint, 0.0, 1.0));
}
