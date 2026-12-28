shader_type spatial;
render_mode cull_back, specular_disabled;

// Black and white waves of the Largo de São Sebastião paving.
uniform vec3 light_stone : source_color = vec3(0.86, 0.83, 0.76);
uniform vec3 dark_stone : source_color = vec3(0.16, 0.15, 0.15);

varying vec2 world_xz;

void vertex() {
	world_xz = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

void fragment() {
	float phase = world_xz.y * 1.6 + sin(world_xz.x * 0.9) * 1.5;
	float wave = sin(phase);
	float blur = max(fwidth(phase), 0.02);
	float stripes = smoothstep(-blur, blur, wave);
	// Far away the stripes are thinner than a pixel: use their average.
	stripes = mix(stripes, 0.5, smoothstep(0.8, 2.2, blur));
	ALBEDO = mix(dark_stone, light_stone, stripes);
	ROUGHNESS = 1.0;
}
