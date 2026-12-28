shader_type spatial;
render_mode unshaded, cull_back;

// Dark, tea-coloured water of the Rio Negro with slow glints.
uniform vec3 deep_color : source_color = vec3(0.075, 0.06, 0.05);
uniform vec3 shine_color : source_color = vec3(0.42, 0.45, 0.44);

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
	ALBEDO = mix(deep_color, shine_color, clamp(grazing * 0.75 + slow * 0.02 + glint, 0.0, 1.0));
}
