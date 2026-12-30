shader_type sky;

// Two stationary noise bands keep the sky inexpensive and the clouds at a distance.
float cloud_noise(vec2 point) {
	vec2 cell = floor(point);
	vec2 fraction = fract(point);
	vec2 blend = fraction * fraction * (3.0 - 2.0 * fraction);
	vec4 seeds = vec4(0.0, 1.0, 53.0, 54.0) + dot(cell, vec2(1.0, 53.0));
	vec4 corners = fract(sin(seeds) * 1327.53);
	return mix(mix(corners.x, corners.y, blend.x), mix(corners.z, corners.w, blend.x), blend.y);
}

void sky() {
	float elevation = max(EYEDIR.y, 0.0);
	vec3 horizon = vec3(0.73, 0.85, 0.89);
	vec3 zenith = vec3(0.23, 0.53, 0.78);
	COLOR = mix(horizon, zenith, pow(elevation, 0.52));
	if (EYEDIR.y > 0.0 && !AT_CUBEMAP_PASS) {
		vec2 plane = EYEDIR.xz * (1.55 / (elevation + 0.16));
		float coverage = cloud_noise(plane) * 0.72 + cloud_noise(plane * 2.7) * 0.28;
		float cloud = smoothstep(0.56, 0.71, coverage) * smoothstep(0.015, 0.2, elevation);
		vec3 cloud_color = mix(vec3(0.81, 0.87, 0.90), vec3(0.98, 0.94, 0.85),
			smoothstep(0.6, 0.83, coverage));
		COLOR = mix(COLOR, cloud_color, cloud * 0.9);
	}
}
