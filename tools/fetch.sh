cd /home/claude/dl
raw(){ mkdir -p "$(dirname "$2")"; curl -sL --retry 3 -m 600 -o "$2" "$1" && echo "ok $(stat -c %s "$2") $2"; }
raw https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx kokoro/kokoro-v1.0.onnx
raw https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin kokoro/voices-v1.0.bin
W=https://raw.githubusercontent.com/turban/webgl-earth/master
for f in 2_no_clouds_4k.jpg fair_clouds_4k.png elev_bump_4k.jpg water_4k.png; do raw $W/images/$f earth/$f; done
raw $W/README.md earth/README.md
T=https://raw.githubusercontent.com/mrdoob/three.js/r160/examples/textures
for f in planets/earth_lights_2048.png planets/moon_1024.jpg terrain/backgrounddetailed6.jpg terrain/grasslight-big.jpg waternormals.jpg; do raw $T/$f three/$f; done
G=https://raw.githubusercontent.com/GPlates/gplates-web-service/master/django/GWS/data/deprecated/MODELS
for f in MERDITH2021/1000_0_rotfile_Merdith_et_al.rot MERDITH2021/shapes_static_polygons_Merdith_et_al.gpmlz MERDITH2021/shapes_coastlines_Merdith_et_al_v2.gpmlz; do raw $G/$f plates/$f; done
B=https://raw.githubusercontent.com/BabylonJS/Assets/master/textures
for f in rockyGround_basecolor.png rockyGround_normal.png rockyGround_metalRough.png sand.jpg grass.png dirt.jpg rock.png floor.png lava/lavatile.jpg ground.jpg tree.png; do raw $B/$f btex/$f; done
P=https://raw.githubusercontent.com/TokisanGames/Terrain3D/main/project/demo/assets
for f in textures/ground037_alb_ht.png textures/ground037_nrm_rgh.png textures/rock023_alb_ht.png textures/rock023_nrm_rgh.png models/RockA.glb models/RockB.glb models/RockC.glb; do raw $P/$f t3d/$f; done
echo DONE
