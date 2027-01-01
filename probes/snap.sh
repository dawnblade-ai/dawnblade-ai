# snap <name>: a copy of the working tree to drive from
. /tmp/claude-0/s/806195266006/scratchpad/env.sh; d=$SP/$1; rm -rf $d; mkdir -p $d; cd /home/user/dawnblade-ai; git ls-files -co --exclude-standard | while read f; do [ -e "$f" ] && echo "$f"; done | tar cf - -T - | tar xf - -C $d
