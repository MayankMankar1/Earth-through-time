cd /home/claude/dl/VSCO-2-CE
git sparse-checkout init --no-cone
printf '%s\n' '/Strings/Violin Section/susVib' '/Strings/Violin Section/Spic' '/Strings/Violin Section/Trem' '/Strings/Viola Section/susvib' '/Strings/Viola Section/spic' '/Strings/Cello Section/susvib' '/Strings/Cello Section/spic' '/Strings/Cello Section/trem' '/Strings/Solo Contrabass/SusVib' '/Strings/Solo Contrabass/Spic' '/Strings/Solo Violin/Arco Vib' '/Strings/Harp' '/Brass/F Horn/sus' '/Brass/Tenor Trombone/sus' '/Brass/Tuba/sus' '/Brass/Trumpet/sus' '/Percussion' '/Keys/Upright Nr1' '/Woodwinds/Flute/susvib' '/Woodwinds/Flute/susNV' '/Woodwinds/Oboe/Vib' '/Woodwinds/Clarinet/susLong' '/VSCO 1 Percussion/varMetal/Cymbals' '/VSCO 1 Percussion/varMetal/Gong/gong' '/VSCO 1 Percussion/drums/bass' '/LICENSE' > .git/info/sparse-checkout
git checkout -q HEAD; du -sh --exclude=.git .
cd ../makehuman; git sparse-checkout init --no-cone
printf '%s\n' '/makehuman/data/3dobjs' '/makehuman/data/rigs' '/makehuman/data/targets/macrodetails' '/makehuman/data/targets/head' '/makehuman/data/targets/arms' '/makehuman/data/targets/torso' '/makehuman/data/targets/nose' '/makehuman/data/targets/forehead' '/makehuman/data/targets/chin' '/makehuman/data/targets/mouth' '/makehuman/data/targets/armslegs' '/LICENSE*' '/license*' > .git/info/sparse-checkout
git checkout -q HEAD; du -sh --exclude=.git .
pip install --break-system-packages /tmp/bpychk/bpy-*.whl 2>&1 | tail -1
echo DONE2
