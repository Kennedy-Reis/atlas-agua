shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;

void vertex() {
	vec4 origin = VIEW_MATRIX * MODEL_MATRIX[3];
	MODELVIEW_MATRIX = mat4(vec4(1, 0, 0, 0), vec4(0, 1, 0, 0), vec4(0, 0, 1, 0), origin);
}

void fragment() {
	vec2 offset = abs(UV - vec2(0.5)) * 2.0;
	float halo = 1.0 - smoothstep(0.0, 0.68, length(offset));
	float rays = exp(-min(offset.x, offset.y) * 65.0) * (1.0 - smoothstep(0.08, 0.95, max(offset.x, offset.y)));
	ALBEDO = vec3(1.0, 0.65, 0.23);
	ALPHA = halo * halo * 0.48 + rays * 0.38;
}
