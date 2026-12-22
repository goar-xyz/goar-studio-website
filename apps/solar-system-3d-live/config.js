window.SOLAR_CONFIG = {
  title: "Solar System 3D",
  dimension: "3D",
  genre: "sandbox",
  accentColor: "#0A192F",
  bgColor: 0x050508,
  starCount: 2500,
  starRadius: 120,

  // AU scale: 1 unit = 0.5 AU roughly for readability. Distances are compressed.
  // Sizes are also compressed so planets remain visible.
  timeScale: 1.0,
  minTimeScale: 0.0,
  maxTimeScale: 64.0,

  camera: {
    fov: 45,
    near: 0.1,
    far: 600,
    startPos: { x: 0, y: 28, z: 62 },
    lookAt: { x: 0, y: 0, z: 0 }
  },

  bodies: [
    {
      id: "sun",
      name: "Sun",
      type: "star",
      radius: 4.2,
      distance: 0,
      orbitalSpeed: 0,
      tilt: 0,
      color: 0xffcc33,
      emissive: 0xffaa00,
      emissiveIntensity: 1.2,
      shininess: 0,
      hasGlow: true,
      info: "The Sun is a G-type main-sequence star at the heart of our solar system. It contains 99.8% of the system's mass."
    },
    {
      id: "mercury",
      name: "Mercury",
      type: "planet",
      radius: 0.55,
      distance: 7.2,
      orbitalSpeed: 0.018,
      tilt: 0.01,
      color: 0x8c8c8c,
      emissive: 0x000000,
      emissiveIntensity: 0,
      info: "Smallest planet and closest to the Sun. Surface temperatures swing from -173C to 427C."
    },
    {
      id: "venus",
      name: "Venus",
      type: "planet",
      radius: 0.85,
      distance: 10.2,
      orbitalSpeed: 0.014,
      tilt: 2.64,
      color: 0xe3bb76,
      emissive: 0x000000,
      emissiveIntensity: 0,
      info: "Hottest planet due to a thick carbon-dioxide atmosphere and runaway greenhouse effect."
    },
    {
      id: "earth",
      name: "Earth",
      type: "planet",
      radius: 0.9,
      distance: 13.8,
      orbitalSpeed: 0.010,
      tilt: 23.44,
      color: 0x2271b3,
      emissive: 0x000000,
      emissiveIntensity: 0,
      hasMoon: true,
      moonRadius: 0.28,
      moonDistance: 2.6,
      moonOrbitalSpeed: 0.030,
      info: "Our home. The only known planet to support life, with liquid water on its surface."
    },
    {
      id: "mars",
      name: "Mars",
      type: "planet",
      radius: 0.65,
      distance: 17.4,
      orbitalSpeed: 0.008,
      tilt: 25.19,
      color: 0xd94f2e,
      emissive: 0x000000,
      emissiveIntensity: 0,
      info: "The Red Planet, home to Olympus Mons, the tallest volcano in the solar system."
    },
    {
      id: "jupiter",
      name: "Jupiter",
      type: "planet",
      radius: 2.4,
      distance: 26.0,
      orbitalSpeed: 0.0045,
      tilt: 3.13,
      color: 0xd4a373,
      emissive: 0x000000,
      emissiveIntensity: 0,
      info: "Largest planet. A gas giant with the Great Red Spot, a storm larger than Earth."
    },
    {
      id: "saturn",
      name: "Saturn",
      type: "planet",
      radius: 2.0,
      distance: 34.0,
      orbitalSpeed: 0.0032,
      tilt: 26.73,
      color: 0xc5ab6e,
      emissive: 0x000000,
      emissiveIntensity: 0,
      hasRings: true,
      ringInner: 2.5,
      ringOuter: 4.6,
      ringColor: 0x9a8c78,
      info: "Famous for its prominent ring system made of ice, rock, and dust."
    },
    {
      id: "uranus",
      name: "Uranus",
      type: "planet",
      radius: 1.25,
      distance: 42.0,
      orbitalSpeed: 0.0022,
      tilt: 97.77,
      color: 0xbbe1e4,
      emissive: 0x000000,
      emissiveIntensity: 0,
      info: "An ice giant that rotates on its side, with an axial tilt of nearly 98 degrees."
    },
    {
      id: "neptune",
      name: "Neptune",
      type: "planet",
      radius: 1.2,
      distance: 50.0,
      orbitalSpeed: 0.0016,
      tilt: 28.32,
      color: 0x3a5b92,
      emissive: 0x000000,
      emissiveIntensity: 0,
      info: "The farthest known major planet, with supersonic winds and a deep blue atmosphere."
    }
  ]
};
