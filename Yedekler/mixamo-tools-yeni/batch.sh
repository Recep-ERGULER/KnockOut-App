#!/bin/bash
A=${FBX_DIR:-Animasyonlar}; C=${CHAR_FBX:-$A/Karakter.fbx}; PY=${PY:-python3}
mkdir -p ${OUT_DIR:-/tmp/mixamo-out}
run(){ key=$1; anims=$2; view=$3; fps=$4
  [ -f assets/exercises/mx_$key.webp ] && return
  rm -rf ${OUT_DIR:-/tmp/mixamo-out}/$key
  SAMPLES=16 $PY -I tools/mixamo/render_clip.py $C "$anims" ${OUT_DIR:-/tmp/mixamo-out}/$key $view 420 $fps > ${OUT_DIR:-/tmp/mixamo-out}/$key.log 2>&1 || { echo "FAIL $key"; return; }
  n=$(ls ${OUT_DIR:-/tmp/mixamo-out}/$key/*.png | wc -l)
  bash tools/mixamo/encode.sh ${OUT_DIR:-/tmp/mixamo-out}/$key assets/exercises/mx_$key $fps $((n/2)) && echo "OK $key $n"
}
F="$A/Medium Step Forward.fbx"; B="$A/Step Backward.fbx"; L="$A/Short Left Side Step.fbx"; R="$A/Short Right Side Step.fbx"
J="$A/Lead Jab.fbx"; JC="$A/Jab Cross.fbx"
run guard "$A/Idle.fbx" 35 15
run jab "$J" 50 15
run jab_cross "$JC" 50 15
run punch_combo "$A/Punch Combo.fbx" 45 15
run step_fb "$F+$B" 75 15
run step_lr "$L+$R" 20 15
run step_4 "$F+$B+$L+$R" 45 15
run step_jab "$F+$J+$B" 60 15
run double_jab "$J+$J+$B+$F" 60 15
run jab_cross_out "$JC+$B+$F" 60 15
run double_jab_cross "$J+$JC" 50 15
run combo_side "$JC+$L+$JC+$R" 40 15
run shadow_controlled "$JC+$F+$JC+$B" 60 15
run punching_bag "$A/Punching Bag.fbx" 45 15
run jogging "$A/Jogging.fbx" 60 15
run walking "$A/Walking.fbx" 60 15
run jump_rope "$A/Jumping Rope.fbx" 60 15
echo ALLDONE
