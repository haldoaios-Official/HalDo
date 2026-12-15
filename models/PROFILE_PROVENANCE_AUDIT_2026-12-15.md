# HalDo female-named GLB provenance audit — 2026-12-15

**Repository:** `haldoaios-Official/HalDo`  
**Audited branch:** `main`  
**Audited commit:** `a93c18539867b50213d2c32f84a2d38870a6f1b9`  
**Recursive Git tree:** `b5466a3f47663fe7625054f08e0169e2bc45eaa7`  
**Scope:** All 179 direct GLB files in `models/adult_male/adult_female/`. This is a per-file embedded-metadata audit, not a clinical or anatomical validation.

## Result

All **179/179** direct files were individually retrieved from the exact `main` paths as base64, decoded, and parsed as GLB 2.0 containers. Every file passed these structural checks:

- GLB magic `glTF`, version 2.
- Declared GLB byte length equals the decoded byte length and Git tree byte size.
- JSON chunk length and JSON parsing succeeded.

All **179/179** JSON documents reported the same provenance markers:

- Generator: `Khronos glTF Blender I/O v5.2.40`.
- Embedded profile label: `profileId: adult_female`.
- Source relation: `adapted_from: adult_male`.
- Adaptation description includes: `visual proportional adaptation`.
- Embedded license claim: `CC BY-SA 4.0`.

This corrects the earlier sample-only wording in the 2026-12-06 audit: the male-source adaptation markers are not limited to three samples. They are present in every one of the 179 direct female-named bone GLBs in the audited main snapshot.

## Interpretation and release boundary

The metadata establishes that this 179-file set is a Blender-exported, visually proportion-adapted derivative of the adult-male source set. It is **not** evidence of an independently modeled female specimen, validated female morphometry, clinically reviewed anatomy, or correct joint registration.

The embedded `CC BY-SA 4.0` value is a per-file metadata claim. This audit does not independently verify upstream ownership, license compatibility of every source contribution, or legal compliance.

This audit reads the GLB header and JSON chunk only. It does **not** decode mesh vertex/index buffers, Draco payloads, recompute geometric bounds, inspect surfaces, validate topology, confirm anatomical landmarks, or test articulation in the browser.

The profile must therefore remain:
- `status: partial`
- `scope: bones_only`
- `validation: not_independently_validated`

Do not label it as a validated female body or use it as a substitute for an independent female anatomical source. The separate rigged female body reference remains a distinct asset and is not automatically registered to these 179 bone files. Infant/neonate remain unavailable.

## Reproducibility

Each row below records the exact repository path, byte size and Git blob SHA from the audited recursive Git tree. These values identify the files used for this review.

| File | Bytes | Git blob SHA |
|---|---:|---|
| `models/adult_male/adult_female/c1_atlas.glb` | 42512 | `f2d041d60fa39f9c2265a9ea067d3e2cf34b240a` |
| `models/adult_male/adult_female/c2.glb` | 75456 | `084dfd4e95101d0c293e8281ecbf80b51f13862e` |
| `models/adult_male/adult_female/c3.glb` | 66708 | `6b600e1f42325a80b768d0f995b643f85c53e9d8` |
| `models/adult_male/adult_female/c4.glb` | 71072 | `d507b77f0988addcfea78c281bdb365922410a26` |
| `models/adult_male/adult_female/c5.glb` | 67284 | `e239a31ee985d9f6a30dad438bb2268d38bbbd39` |
| `models/adult_male/adult_female/c6.glb` | 61116 | `d1d8574c71d548d2b0b3e3c25917650cdfa5e300` |
| `models/adult_male/adult_female/c7.glb` | 53576 | `53ac69acbc328e954cdd1c9e1e4a7a2839bbca6d` |
| `models/adult_male/adult_female/coccyx.glb` | 17952 | `4cb576239fce70df097c81146994c1b443879d20` |
| `models/adult_male/adult_female/l1.glb` | 58456 | `f86e56a9b63a811ae99c662367f73e980db87a41` |
| `models/adult_male/adult_female/l2.glb` | 59884 | `e1524147a8d295454a42e72736c999ac70c9bb52` |
| `models/adult_male/adult_female/l3.glb` | 68332 | `d039abc43455d2d7bbbb3426af72aba399e1c8c3` |
| `models/adult_male/adult_female/l4.glb` | 67040 | `249f640dd040ab8cefdc9f93b253ad1ce5b9ca26` |
| `models/adult_male/adult_female/l5.glb` | 54424 | `8934a2cebfe4414844748e813cc9ed5bf98c1e45` |
| `models/adult_male/adult_female/left_calcaneus.glb` | 42868 | `79ff667df8434ebe4f567858dcbfe5c6d3953f4c` |
| `models/adult_male/adult_female/left_capitate.glb` | 18096 | `71104ae2013342b0eddb53de54a106080322a1cf` |
| `models/adult_male/adult_female/left_clavicle.glb` | 16880 | `80891b4d38c16d7b09083fc9794d8f99aa192a95` |
| `models/adult_male/adult_female/left_coxal.glb` | 46872 | `79ed296c924c479bf1ce39108480ab9766a5225e` |
| `models/adult_male/adult_female/left_cuboid.glb` | 34800 | `85310e1c85bac8794398f8de75cde367d227183c` |
| `models/adult_male/adult_female/left_digit_1_distal.glb` | 17172 | `52bb98f5ddab2e1272321c2930c49ee6dd5b35fd` |
| `models/adult_male/adult_female/left_digit_1_proximal.glb` | 17540 | `ca44b66b10ffe3ddbf228ffa4c96f42d966e449b` |
| `models/adult_male/adult_female/left_digit_2_distal.glb` | 16104 | `7ba2f0dfef80e674c16bfaf639a2596a233fef7b` |
| `models/adult_male/adult_female/left_digit_2_middle.glb` | 18460 | `54f16b2b98646adbfc12372deed880c101d86511` |
| `models/adult_male/adult_female/left_digit_2_proximal.glb` | 18368 | `33e870a16c5ac0b36289a44b318e7089941d5203` |
| `models/adult_male/adult_female/left_digit_3_distal.glb` | 13852 | `c0dee88331c29195ce6ca330ada33875c77fd20a` |
| `models/adult_male/adult_female/left_digit_3_middle.glb` | 17292 | `de19104e6f91bab77d6d0ace74f625043d01ee64` |
| `models/adult_male/adult_female/left_digit_3_proximal.glb` | 16468 | `7f9c9cf967c9ddda85e914aa0a2f692fa7910357` |
| `models/adult_male/adult_female/left_digit_4_distal.glb` | 15052 | `1caada84309e7e08fd148fc959577138d2e25ff5` |
| `models/adult_male/adult_female/left_digit_4_middle.glb` | 18344 | `cfb8e1594538757ca9b31658b972db5ebaaa3617` |
| `models/adult_male/adult_female/left_digit_4_proximal.glb` | 16704 | `5191babe74f3a2b7ee63f7610eb0b50b03573307` |
| `models/adult_male/adult_female/left_digit_5_distal.glb` | 13804 | `75d25b1cecfb92fbfd3e2a5747d003c7281d287b` |
| `models/adult_male/adult_female/left_digit_5_middle.glb` | 15816 | `16a5a9a69e024f356550da686a1143beab8260ca` |
| `models/adult_male/adult_female/left_digit_5_proximal.glb` | 16772 | `9992476e67e8de7bed4a6863b3066f50e05a9df6` |
| `models/adult_male/adult_female/left_femur.glb` | 22024 | `04532c2421b582e2f9c64938158669e7015ee77f` |
| `models/adult_male/adult_female/left_fibula.glb` | 8864 | `fca2c032b2674b665a253aea6dd945d982c33766` |
| `models/adult_male/adult_female/left_hamate.glb` | 19896 | `2b4b8373c9dc9d333ac42e30b7936563f4bbe949` |
| `models/adult_male/adult_female/left_humerus.glb` | 19512 | `a00e76140856b751fec8961ec0a1a1216b514d70` |
| `models/adult_male/adult_female/left_intermediate_cuneiform.glb` | 29276 | `f55891eae9982269c7bb9d57068ee71f3dd616e3` |
| `models/adult_male/adult_female/left_lateral_cuneiform.glb` | 29848 | `bc6f483cdc61c29153ba325d384ae54fbc783f0d` |
| `models/adult_male/adult_female/left_lunate.glb` | 16356 | `0006fe49d159d9c7b69955c0066770fb8c7d4a83` |
| `models/adult_male/adult_female/left_medial_cuneiform.glb` | 36872 | `7f7ec9dc120df16e1b15729ab5c2093bbbd6d03e` |
| `models/adult_male/adult_female/left_metacarpal_1.glb` | 19228 | `b5df4e112f1c793e2b3e0377ccae8baf9fdf41ac` |
| `models/adult_male/adult_female/left_metacarpal_2.glb` | 17332 | `e0e2cc050f0a871b3ed3243187aaeef9c2b06b36` |
| `models/adult_male/adult_female/left_metacarpal_3.glb` | 17556 | `b504e3482cdb759b6f56337781b6665268e28b3c` |
| `models/adult_male/adult_female/left_metacarpal_4.glb` | 15808 | `e5891a379615ee0e9039b164ba36e84d94ccbb42` |
| `models/adult_male/adult_female/left_metacarpal_5.glb` | 15464 | `2fee9a4d569d94d5061a041c1b3b4ce4bfc24b9b` |
| `models/adult_male/adult_female/left_metatarsal_1.glb` | 18928 | `82e306693177e3a03c69cf95b70714d1895b7433` |
| `models/adult_male/adult_female/left_metatarsal_2.glb` | 17260 | `ee92f4d0a3daebeee11420058723acfbac3e6b0d` |
| `models/adult_male/adult_female/left_metatarsal_3.glb` | 15624 | `feda2854839f471b6006f166cfdfc9b0e8f35aae` |
| `models/adult_male/adult_female/left_metatarsal_4.glb` | 16320 | `6d02bf8fd246f9107019b94dd942f2653833534b` |
| `models/adult_male/adult_female/left_metatarsal_5.glb` | 15980 | `5ba7c59b5524d8af7762adfce1e6ab8991a80ed3` |
| `models/adult_male/adult_female/left_navicular.glb` | 28440 | `f3234de9bfba335cad29940201b83b660bd56e5c` |
| `models/adult_male/adult_female/left_patella.glb` | 16736 | `997e64460dfcaa0ab4bf6144e79c2f8f3ff669c9` |
| `models/adult_male/adult_female/left_pisiform.glb` | 10300 | `06ba2a24fda6bef11b3e659a483a90007340406e` |
| `models/adult_male/adult_female/left_radius.glb` | 9284 | `e56081cb8f8bfb139e2c6d5f358629f95ec1e429` |
| `models/adult_male/adult_female/left_rib_1.glb` | 17928 | `37b7f644079cdf55ee4b715b959572e5e430f5fc` |
| `models/adult_male/adult_female/left_rib_10.glb` | 14316 | `6cf53030bf1dcf2d6389b179ba181d757376a650` |
| `models/adult_male/adult_female/left_rib_11.glb` | 13304 | `3f70a548131f25c361acb7c6c4893cf5482daaf8` |
| `models/adult_male/adult_female/left_rib_12.glb` | 12492 | `6e8ec0638950b1c636ced1345714c1fcaac2e7bc` |
| `models/adult_male/adult_female/left_rib_2.glb` | 17272 | `ab5c4ff1e001b22bb480ef302b4a8f925944bc97` |
| `models/adult_male/adult_female/left_rib_3.glb` | 16988 | `41ff4c81b22c2e9e00b1e5dc30b769e9c84e3ac5` |
| `models/adult_male/adult_female/left_rib_4.glb` | 16256 | `c78258f5c3ad567245578792724227d7fc0765c6` |
| `models/adult_male/adult_female/left_rib_5.glb` | 13936 | `8c76442bfa9969202f605bc9003564eb1807fe9f` |
| `models/adult_male/adult_female/left_rib_6.glb` | 14272 | `13d4c12d7b9c8e3a4121dde9310ffa6d0079c55f` |
| `models/adult_male/adult_female/left_rib_7.glb` | 14908 | `565f869e3d0a525eeeee69a8f6b18046a31f1202` |
| `models/adult_male/adult_female/left_rib_8.glb` | 15676 | `a619e3ae23e19c61ebe757dcafebb9f887e2bc26` |
| `models/adult_male/adult_female/left_rib_9.glb` | 15900 | `9a8c786fea0ae9ac592382d6187fa7e3d2c76f31` |
| `models/adult_male/adult_female/left_scaphoid.glb` | 15516 | `34fcaab0d5117a7d646344ef5e9794a88e02d8f3` |
| `models/adult_male/adult_female/left_scapula.glb` | 36832 | `e1f9fdb7ec74d81866ac777918f1c26521dc6f91` |
| `models/adult_male/adult_female/left_talus.glb` | 38496 | `05522c4fa9f33d79648319359e587f10499e6ff1` |
| `models/adult_male/adult_female/left_tibia.glb` | 15436 | `9c8f80768a755b62d96b90265294cfc0519eb426` |
| `models/adult_male/adult_female/left_toe_1_distal.glb` | 18352 | `1e141f38e2e4e2cb7577725bc3f88da22087cfa3` |
| `models/adult_male/adult_female/left_toe_1_proximal.glb` | 17612 | `f67f7ff0a0fbd695672135ff7d299f4ae587b71b` |
| `models/adult_male/adult_female/left_toe_2_distal.glb` | 11024 | `f345427ac45c4463352f014ff089336b74b9f2db` |
| `models/adult_male/adult_female/left_toe_2_middle.glb` | 14328 | `183a755b4311751f85b5b33e87eba67b248912a0` |
| `models/adult_male/adult_female/left_toe_2_proximal.glb` | 16204 | `5c723212e9028a6eac7b1f084b707bbced273fa8` |
| `models/adult_male/adult_female/left_toe_3_distal.glb` | 9472 | `037892821b81dbae2e293d25da7b2e2c7fad2ea5` |
| `models/adult_male/adult_female/left_toe_3_middle.glb` | 13580 | `6ca331b362d11329f9dd0ee3f9f4a6693886ec03` |
| `models/adult_male/adult_female/left_toe_3_proximal.glb` | 14948 | `cfeb78df6c3687abfe98ac4c22b1347df25eaef1` |
| `models/adult_male/adult_female/left_toe_4_distal.glb` | 9672 | `255c2697ddb85201adee428246dc56eccf37bb72` |
| `models/adult_male/adult_female/left_toe_4_middle.glb` | 13116 | `ed8b355202b5eef9a7ed0f0c1974d8bdf445e536` |
| `models/adult_male/adult_female/left_toe_4_proximal.glb` | 16108 | `3c74d1690d50f4566f084ecf88a539623b623bfe` |
| `models/adult_male/adult_female/left_toe_5_distal.glb` | 10296 | `a840ab3eaf80e07a7628cd807077c2d18923e25a` |
| `models/adult_male/adult_female/left_toe_5_middle.glb` | 9760 | `e7353792f60f436fa44722784a6319cfb626a4df` |
| `models/adult_male/adult_female/left_toe_5_proximal.glb` | 15912 | `4a743ca75328c32b1221dffb12f109c6e0b324a1` |
| `models/adult_male/adult_female/left_trapezium.glb` | 19180 | `493ed902f53682b1b25ab2cce6e06ceb762f79a1` |
| `models/adult_male/adult_female/left_trapezoid.glb` | 14904 | `ba78865299ee76e161f030494cfbd7afa0f6b9f8` |
| `models/adult_male/adult_female/left_triquetrum.glb` | 15116 | `5e823a6e519148c472c7940554af1e10c202b92c` |
| `models/adult_male/adult_female/left_ulna.glb` | 11656 | `b451cd12d7ca3c25632d420bcc40c981cb228f5a` |
| `models/adult_male/adult_female/mandible.glb` | 74896 | `eb3c74586408d10eac0205454937dbbf78182df3` |
| `models/adult_male/adult_female/right_calcaneus.glb` | 42836 | `ee54c1c09aeb7446777fc19110d487c47953fb25` |
| `models/adult_male/adult_female/right_capitate.glb` | 18060 | `c3f8bcfd0098ab98bf13b999c699853067bd03dc` |
| `models/adult_male/adult_female/right_clavicle.glb` | 16840 | `0fa77daa9a5291a419f5dd4c5f0a820bfb5675d1` |
| `models/adult_male/adult_female/right_coxal.glb` | 46820 | `9ee3ffa0d871ff85ef38223f249985256749dc24` |
| `models/adult_male/adult_female/right_cuboid.glb` | 34768 | `77745c7e18d67b71aab88d03f53d40c78ea9d663` |
| `models/adult_male/adult_female/right_digit_1_distal.glb` | 17136 | `f2e491a4c0e3a2dfb56511c1f54a8d44d4f504e7` |
| `models/adult_male/adult_female/right_digit_1_proximal.glb` | 17504 | `6a64b5e1891a3a4c4f969a521018773047e17f01` |
| `models/adult_male/adult_female/right_digit_2_distal.glb` | 16068 | `0254504f74a126e222a7340ecc38c38f99c640fd` |
| `models/adult_male/adult_female/right_digit_2_middle.glb` | 18428 | `be15fe16fce3c7dff96668b832681acf633f7677` |
| `models/adult_male/adult_female/right_digit_2_proximal.glb` | 18332 | `3cfbd730fe37782d1ce1486e67bc986b515f6728` |
| `models/adult_male/adult_female/right_digit_3_distal.glb` | 13816 | `14c14aaeded7379592b0aca2f5fa2865e0826bbb` |
| `models/adult_male/adult_female/right_digit_3_middle.glb` | 17256 | `cf474dd1755aaf7146f71ca2016317033a2b57b9` |
| `models/adult_male/adult_female/right_digit_3_proximal.glb` | 16432 | `a663f99385e5a6767dc52b83379c027e23548685` |
| `models/adult_male/adult_female/right_digit_4_distal.glb` | 15016 | `de6944ede81f3376f283e7569e1da23ee7b3aee6` |
| `models/adult_male/adult_female/right_digit_4_middle.glb` | 18308 | `f1cda1e002fcfb741c7c02c3c7206913c0cec26b` |
| `models/adult_male/adult_female/right_digit_4_proximal.glb` | 16672 | `98f3c534707bcd2df09ee49a3a036cd4d613f2c9` |
| `models/adult_male/adult_female/right_digit_5_distal.glb` | 13772 | `232b0daa68456f22b79f6d0e81c54bdf5cceba5b` |
| `models/adult_male/adult_female/right_digit_5_middle.glb` | 15784 | `2e0f08e92d7610e8c86dc050ce80aef7f8c3c181` |
| `models/adult_male/adult_female/right_digit_5_proximal.glb` | 16736 | `1fd853fd3093147df9369571fe1754448e7a95c2` |
| `models/adult_male/adult_female/right_femur.glb` | 21956 | `f4a1f25e909d85621e06f3934995d8c93adbc1c7` |
| `models/adult_male/adult_female/right_fibula.glb` | 8832 | `15ec5548fd5ffcbb4712c83f6fba5b9b05f6371c` |
| `models/adult_male/adult_female/right_hamate.glb` | 19860 | `bac836d75234311d58a9ce4fc04ec23d87e5ab17` |
| `models/adult_male/adult_female/right_humerus.glb` | 19476 | `b8ce6436dcd9ba7a7627ccbb3b8026d350bc7944` |
| `models/adult_male/adult_female/right_intermediate_cuneiform.glb` | 29240 | `f3add5612927a91f09ea72e7727b3132d7813870` |
| `models/adult_male/adult_female/right_lateral_cuneiform.glb` | 29816 | `a6960ec0dd1492f802c02a58bc526c671e75c29e` |
| `models/adult_male/adult_female/right_lunate.glb` | 16320 | `b63f5ef1a5d4eefbd4e7f862a2d91420b2f78bcf` |
| `models/adult_male/adult_female/right_medial_cuneiform.glb` | 36840 | `e442b1aff738b0ae90747ed422b62b5d6d993c55` |
| `models/adult_male/adult_female/right_metacarpal_1.glb` | 19192 | `c0a61a5aa41a4883556ac8a40b37d30fdb784f78` |
| `models/adult_male/adult_female/right_metacarpal_2.glb` | 17300 | `701709909f584fab478f3c3973c619dddc27202a` |
| `models/adult_male/adult_female/right_metacarpal_3.glb` | 17524 | `816e6be1d4f7b53e80be8ae70dff0b57b15c6d4f` |
| `models/adult_male/adult_female/right_metacarpal_4.glb` | 15772 | `459324f2ac3b800c91223b54576c9ee43429602b` |
| `models/adult_male/adult_female/right_metacarpal_5.glb` | 15428 | `fb5ffcc30259062c15cf927fe0bb0631475ac4dd` |
| `models/adult_male/adult_female/right_metatarsal_1.glb` | 18860 | `d1941c2b0fe04f4541dec872581ffcbf33392db0` |
| `models/adult_male/adult_female/right_metatarsal_2.glb` | 17192 | `ac486d8ea72a1978e82edb9d3e98373da3faf36c` |
| `models/adult_male/adult_female/right_metatarsal_3.glb` | 15556 | `d6417284dbeb21d8309aec16f4ad5663a9fb11c3` |
| `models/adult_male/adult_female/right_metatarsal_4.glb` | 16252 | `ed1f4207da7198571278a122764fbefedc4690ed` |
| `models/adult_male/adult_female/right_metatarsal_5.glb` | 15912 | `2b448b063260e167c87ee15b71481a13c9cd3db9` |
| `models/adult_male/adult_female/right_navicular.glb` | 28404 | `f6e807c241f77d68f360b0cb7009dd0c83b863bd` |
| `models/adult_male/adult_female/right_patella.glb` | 16704 | `984e206c54c6edf29c7079954710b50098cc4ae1` |
| `models/adult_male/adult_female/right_pisiform.glb` | 10264 | `c43df068b33955cc053db228a465e02c93d6cf9b` |
| `models/adult_male/adult_female/right_radius.glb` | 9248 | `7006dd5987ba5f2c8f925a781c4d853dfc5cea5a` |
| `models/adult_male/adult_female/right_rib_1.glb` | 17892 | `68c7f6c7586acdeb0ac44ca0b223e7518a4f92f5` |
| `models/adult_male/adult_female/right_rib_10.glb` | 14284 | `ce50b31577d9abe7798e5fcb26c41ae6f861dc26` |
| `models/adult_male/adult_female/right_rib_11.glb` | 13268 | `5b03bd9b198576de7b403a8ed864c4290ed41095` |
| `models/adult_male/adult_female/right_rib_12.glb` | 12456 | `dd9ea2e50fd5b1c4b2c5ada5affdcafc35ade6e9` |
| `models/adult_male/adult_female/right_rib_2.glb` | 17240 | `6b98c8228ab3b56a758c27cc8912da01d862d4b6` |
| `models/adult_male/adult_female/right_rib_3.glb` | 16952 | `f8181555c44f444d3ea8aa4102bf264d173bbb3b` |
| `models/adult_male/adult_female/right_rib_4.glb` | 16220 | `64cae4f3bb6e763fbb14861cf9fff81d63fb1070` |
| `models/adult_male/adult_female/right_rib_5.glb` | 13900 | `f1a355192994685e72aa27cd9881d77317a7f8bb` |
| `models/adult_male/adult_female/right_rib_6.glb` | 14240 | `ecfbc3e3150e3feb9ce0666a10f8f0cdf5a3ca02` |
| `models/adult_male/adult_female/right_rib_7.glb` | 14872 | `e78d2e6d7cba1e3ad4d880234f0d3bb46f163a00` |
| `models/adult_male/adult_female/right_rib_8.glb` | 15640 | `0c141350bcc48c73bab38c1f2c51dfd046f5aad4` |
| `models/adult_male/adult_female/right_rib_9.glb` | 15864 | `6ab327ea4e5e77264f9944ef7f33635cb4d37e9e` |
| `models/adult_male/adult_female/right_scaphoid.glb` | 15480 | `0575ece01b05510f9498d3d50c618ec5cab132b9` |
| `models/adult_male/adult_female/right_scapula.glb` | 36792 | `fdd8eaa50d6e021d3a280cd79016de4ed7019d2c` |
| `models/adult_male/adult_female/right_talus.glb` | 38460 | `4684be6f153c7f60d150a6f0e619725225ab007e` |
| `models/adult_male/adult_female/right_tibia.glb` | 15400 | `a134fd093bd64bee917d6069e782483f3a08cd92` |
| `models/adult_male/adult_female/right_toe_1_distal.glb` | 18280 | `76dacac4d4eee1cefc8f35490ed200f9e5a28a1e` |
| `models/adult_male/adult_female/right_toe_1_proximal.glb` | 17544 | `9cb0eade704f14b1117df6a1626a6196f02a4b68` |
| `models/adult_male/adult_female/right_toe_2_distal.glb` | 10956 | `96cf7566decc3f7fe897f977889f64d883751a4f` |
| `models/adult_male/adult_female/right_toe_2_middle.glb` | 14260 | `2c1783c173a382aad335ebb620cd70edc255ad53` |
| `models/adult_male/adult_female/right_toe_2_proximal.glb` | 16136 | `6227cb3bd14cc1a29a381182bdb21c3f619b264c` |
| `models/adult_male/adult_female/right_toe_3_distal.glb` | 9404 | `8764d0edac8722ae96a944bd22890ac2e85ee322` |
| `models/adult_male/adult_female/right_toe_3_middle.glb` | 13512 | `586dbf9895c464ba3a2386b1bd18473e11f0a9bc` |
| `models/adult_male/adult_female/right_toe_3_proximal.glb` | 14880 | `5cfe311096b4908fab353db731219088c04b63e1` |
| `models/adult_male/adult_female/right_toe_4_distal.glb` | 9604 | `5741872f9bce3c64ec3b2a4f10e49d1bb560c57a` |
| `models/adult_male/adult_female/right_toe_4_middle.glb` | 13048 | `8147145ac9ede122f54065ae797fd9655bf3d02b` |
| `models/adult_male/adult_female/right_toe_4_proximal.glb` | 16040 | `ce747ea7c5f34530731769b17e5f438cf2764382` |
| `models/adult_male/adult_female/right_toe_5_distal.glb` | 10228 | `5d1ab70b90e34a9beed839be3c28e124f6098d03` |
| `models/adult_male/adult_female/right_toe_5_middle.glb` | 9692 | `39c8950326e82212bc56ed82d82409172fddfedb` |
| `models/adult_male/adult_female/right_toe_5_proximal.glb` | 15840 | `ecb2ef7bd02d000236959c50177d76afe1554e3a` |
| `models/adult_male/adult_female/right_trapezium.glb` | 19144 | `a13288e0b861b474486dea7f2115603edeafa2bd` |
| `models/adult_male/adult_female/right_trapezoid.glb` | 14868 | `c6b6442ec10888dfa116b90ff37e37484e676470` |
| `models/adult_male/adult_female/right_triquetrum.glb` | 15088 | `dc5a0971304798fb31154b66f291cd6335486de5` |
| `models/adult_male/adult_female/right_ulna.glb` | 11620 | `f1a05edd7762c6e3d9e1ff86ec6e825cd5659aa0` |
| `models/adult_male/adult_female/sacrum.glb` | 120400 | `6ee1bb9abde68dde7c71640e915c5305de1bb56b` |
| `models/adult_male/adult_female/skull.glb` | 7392168 | `e79867e98d24dda12b6a604585826b724302ef5c` |
| `models/adult_male/adult_female/sternum.glb` | 78880 | `b293ef9c4889f2b6f827a8556c45fef198ee0ee2` |
| `models/adult_male/adult_female/t1.glb` | 46920 | `611d4c976526aa4a5bd37b1d24b72739d8fd3bc3` |
| `models/adult_male/adult_female/t10.glb` | 61944 | `49e53b0004b721824b94dc9caf9db98855f02e5b` |
| `models/adult_male/adult_female/t11.glb` | 62488 | `e29d18898d75013243038eaa1b0090df377afcb1` |
| `models/adult_male/adult_female/t12.glb` | 59036 | `41df9455195e5a1fb2c4fd76b9e0e82bea661c64` |
| `models/adult_male/adult_female/t2.glb` | 54176 | `491d073b8d2af6c734f3852b5522491e8a7f9e74` |
| `models/adult_male/adult_female/t3.glb` | 54988 | `72fc841f53c58f37443395f2aa9dadfa5747d9e9` |
| `models/adult_male/adult_female/t4.glb` | 55048 | `b1556f8fc8493dd192da18d3730c27881474d780` |
| `models/adult_male/adult_female/t5.glb` | 55516 | `33793383db3bc8277c59f67bee3f5cd4454f44ab` |
| `models/adult_male/adult_female/t6.glb` | 58272 | `6b4b35e8319ffe2d9e9678442b18fc00904b8fbe` |
| `models/adult_male/adult_female/t7.glb` | 57960 | `eb8653db8967ef6eb1b8a925c964813ae28cb68f` |
| `models/adult_male/adult_female/t8.glb` | 58564 | `db6e0c0be0b155adacddf1445fcec49412536a84` |
| `models/adult_male/adult_female/t9.glb` | 62652 | `9afe3ebc7dd94341449b130bce597c647ce3822d` |

## Required next steps

1. Keep the provenance boundary explicit in the UI and profile catalog.
2. Compare the adapted female-named mesh geometry with the corresponding male sources, including topology, vertex counts, transforms, bounds and surface deviation; do not infer anatomy from the metadata.
3. Independently validate a real female source or obtain a properly licensed, source-documented female anatomy dataset.
4. Register the separate female rig and bone parts only from real landmarks and reviewed transforms.
5. Keep the profile partial until geometry, articulation, browser loading and anatomical review have passed.

**Conclusion:** metadata provenance is now audited for all 179 files; anatomical validity and independent female morphology are not established.
