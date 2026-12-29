# BMX City (working title)

A 3D open world BMX game. You ride from one part of the city to another by finding lines through its roads, parks, ramps, roofs and water.

## Decided for the prototypes

- **Camera**: fixed angle, 50° down, city turned 45° so two sides of every building show. It follows the rider and zooms, and never turns.
- **Seeing the rider**: anything between the camera and the rider is cut away. Tall buildings sit on the far sides, low houses on the near sides.
- **Judging height from above**: a trail, the rider's shadow and a landing ring appear on every jump.
- **One colour means "ride this"**: ramp lips, rails, run-up arrows and goals share a colour used for nothing else on the street.
- **Surface**: the city is a height field, so any roof, ledge or bank can be ridden.

## Look prototypes

`look-prototypes/` holds one rideable neighbourhood drawn in three looks: Golden hour, Zine and After rain.

    python3 -m http.server 5188 --directory look-prototypes

`node check-route.mjs` rides the demo route without graphics and reports crashes, splashes and jump sizes.
