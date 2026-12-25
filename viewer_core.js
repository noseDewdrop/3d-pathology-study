/* ============================================================================
 * LaPri Dual-Edition 3D Pathology Reader Study — Apple Retina Microscopy Engine
 * Matches LaPri_Comparison_Showcase.html visual fidelity & rendering precision:
 *   - Crisp Retina DPR canvas rendering (shared GT linear display window)
 *   - Unified Apple Channel Palette (#0DD1FF Cyan, #FF5C3D Coral, #2EDB6B Emerald)
 *     + Clinical Virtual H&E Beer-Lambert + Single-Channel & Grayscale Modes
 *   - Tissue-Level FOV <-> Pixel-Identical Multi-Cellular Zoom (clickable ROI box)
 *   - Apple Non-Input Axial Sampling Proof Ribbon SVG (observed z_obs vs z*)
 *   - Orthogonal XZ/YZ Depth Strip with white z_obs ticks & Apple Blue z* line
 *   - Non-whiteout Alpha-Composited 3D IMC / Beer-Lambert H&E / Depth-Cued MIP 3D
 *   - Interactive Split-Curtain (◀▶) & High-Res Lightbox support
 * ============================================================================ */

window.LaPriCore = (function () {
  const API_BASE = (new URLSearchParams(location.search).get("api") || "").replace(/\/+$/, "");

  function sanitizeId(rid) {
    return (rid || "").trim().replace(/[^\p{L}\p{N}_-]/gu, "").slice(0, 32);
  }

  // Exact Apple Showcase palette (matching LaPri_Comparison_Showcase.html)
  const QUAL_PALETTE = [
    [0.05, 0.82, 1.00], // Ch0: Crisp Cyan (#0DD1FF)
    [1.00, 0.36, 0.24], // Ch1: Vivid Coral-Amber (#FF5C3D)
    [0.18, 0.86, 0.42], // Ch2: Crisp Emerald (#2EDB6B)
  ];

  // Cohort clinical & lay metadata (Primary Chinese + Secondary English)
  const COHORT_META = {
    tripath: {
      name: "人源前列腺 3D 光片病理（TriPath OTLS）",
      en: "Human Prostate 3D Open-Top Light-Sheet (OTLS)",
      layName: "三维前列腺腺体组织样本",
      layEn: "3D Prostate Glandular Tissue",
      defaultMode: "he",
      supportsHE: true,
      channels: [
        { name: "DRAQ5 细胞核", role: "细胞核", hex: "#0DD1FF" },
        { name: "Eosin 胞质/基质", role: "胞质基质", hex: "#FF5C3D" },
        { name: "双光片结构均值", role: "双光片均值", hex: "#2EDB6B" },
      ],
      legend: [
        { color: "#7c3aed", label: "细胞核 (H)" },
        { color: "#f472b6", label: "胞质/基质 (E)" }
      ],
      diagTitle: "2. 前列腺腺体良恶性与结构分级判读",
      diagEn: "Prostate Glandular Architecture & Malignancy Grading (vs. 3D GT Concordance)",
      diagOpts: [
        { val: "benign_regular", label: "良性 / 规则单层腺腔", en: "Benign / Regular" },
        { val: "atypical_suspicious", label: "非典型 / 可疑异型增生", en: "Atypical / Suspicious" },
        { val: "carcinoma_fused", label: "腺癌样融合 / 筛状 / 浸润", en: "Carcinoma-like / Fused" },
        { val: "ungradable", label: "图像失真无法定级", en: "Ungradable (Artifact)" }
      ]
    },
    cycif: {
      name: "人源黑色素瘤 3D 多重免疫荧光（3D-CyCIF）",
      en: "Human Melanoma 3D Multiplex Immunofluorescence (3D-CyCIF)",
      layName: "三维多色荧光黑色素瘤样本",
      layEn: "3D Multiplex Fluorescent Tissue",
      defaultMode: "composite",
      supportsHE: false,
      channels: [
        { name: "DNA (Hoechst)", role: "细胞核染色质", hex: "#0DD1FF" },
        { name: "β-actin / Ki-67", role: "肌动蛋白/功能通道", hex: "#FF5C3D" },
        { name: "β-tubulin / 膜", role: "微管/胞膜骨架", hex: "#2EDB6B" },
      ],
      legend: [
        { color: "#0DD1FF", label: "DNA 核" },
        { color: "#FF5C3D", label: "Ch2 蛋白" },
        { color: "#2EDB6B", label: "Ch3 骨架/膜" }
      ],
      diagTitle: "2. 视野内增殖活性与核-胞质结构完整性临床分级",
      diagEn: "Clinical Proliferation & Nuclear-Cytoskeletal Grading (vs. 3D GT Concordance)",
      diagOpts: [
        { val: "ki67_low", label: "低活性 / 核形规则均一", en: "Low / Uniform" },
        { val: "ki67_mid", label: "中度活性 / 局部异型", en: "Moderate / Focal Atypia" },
        { val: "ki67_high", label: "高活性 / 显著异型密集", en: "High / Dense Pleomorphic" },
        { val: "ungradable", label: "标志物模糊无法评估", en: "Ungradable (Artifact)" }
      ]
    },
    cycif_clin: {
      name: "人源黑色素瘤 · 临床切片退化修复（错位/交错单染）",
      en: "Human Melanoma · Clinical Sectioning Restoration (Jitter / Interleaved)",
      layName: "三维荧光样本（切片错位 / 缺损修复）",
      layEn: "3D Fluorescence (Clinical Section Restoration)",
      defaultMode: "composite",
      supportsHE: false,
      channels: [
        { name: "DNA (Hoechst)", role: "细胞核染色质", hex: "#0DD1FF" },
        { name: "β-actin / Ki-67", role: "功能蛋白通道", hex: "#FF5C3D" },
        { name: "β-tubulin / 膜", role: "胞膜/骨架对齐", hex: "#2EDB6B" },
      ],
      legend: [
        { color: "#0DD1FF", label: "DNA 核" },
        { color: "#FF5C3D", label: "Ch2 蛋白" },
        { color: "#2EDB6B", label: "Ch3 骨架/膜" }
      ],
      diagTitle: "2. 退化修复后多通道共定位与临床分级判读",
      diagEn: "Post-Restoration Multi-Channel Co-localization & Grading",
      diagOpts: [
        { val: "ki67_low", label: "低活性 · 跨层对齐可靠", en: "Low · Reliable" },
        { val: "ki67_mid", label: "中活性 · 跨层对齐可靠", en: "Moderate · Reliable" },
        { val: "ki67_high", label: "高活性 · 跨层对齐可靠", en: "High · Reliable" },
        { val: "ungradable", label: "错位/撕裂失真无法定级", en: "Ungradable (Artifact)" }
      ]
    },
    imc: {
      name: "人源 HER2+ 乳腺癌 3D 质谱流式成像（3D-IMC）",
      en: "Human HER2+ Breast Cancer 3D Imaging Mass Cytometry (3D-IMC)",
      layName: "三维乳腺肿瘤-间质分区样本",
      layEn: "3D Breast Tumor–Stroma Compartment",
      defaultMode: "composite",
      supportsHE: false,
      channels: [
        { name: "Ir193 (DNA)", role: "肿瘤/间质细胞核", hex: "#0DD1FF" },
        { name: "PanCK (Lu175)", role: "上皮肿瘤标志物", hex: "#FF5C3D" },
        { name: "Vimentin (Sm149)", role: "间质微环境基质", hex: "#2EDB6B" },
      ],
      legend: [
        { color: "#0DD1FF", label: "Ir193 核" },
        { color: "#FF5C3D", label: "PanCK 上皮" },
        { color: "#2EDB6B", label: "Vimentin 间质" }
      ],
      diagTitle: "2. 乳腺肿瘤上皮（PanCK+）与间质（Vim+）浸润格局判读",
      diagEn: "Breast Tumor Epithelium vs. Stroma Growth Pattern",
      diagOpts: [
        { val: "well_circumscribed", label: "团巢状 · 边界清楚", en: "Well-Circumscribed Nest" },
        { val: "infiltrative", label: "条索 / 弥漫浸润生长", en: "Infiltrative Growth" },
        { val: "stroma_dominant", label: "间质为主 / 散在肿瘤细胞", en: "Stroma-Dominant" },
        { val: "ungradable", label: "边界混杂无法界定", en: "Ungradable (Artifact)" }
      ]
    },
    f40x_ood: {
      name: "40× 高倾角细胞核三维病理（KiMorph 26063）",
      en: "40× High-Tilt Nuclei 3D Pathology (Unseen Site 5)",
      layName: "高倍三维倾斜细胞核样本",
      layEn: "High-Magnification 3D Tilted Nuclei",
      defaultMode: "he",
      supportsHE: true,
      channels: [
        { name: "Nuclei", role: "细胞核形态通道", hex: "#0DD1FF" },
        { name: "Cytoplasm", role: "胞质荧光通道", hex: "#FF5C3D" },
        { name: "Autofluor.", role: "组织自发荧光", hex: "#2EDB6B" },
      ],
      legend: [
        { color: "#7c3aed", label: "细胞核 (H)" },
        { color: "#f472b6", label: "胞质/基质 (E)" }
      ],
      diagTitle: "2. 三维核异型性 / 核多形性病理分级",
      diagEn: "3D Nuclear Pleomorphism & Atypia Grading",
      diagOpts: [
        { val: "low_atypia", label: "轻度 / 核形规则均一", en: "Mild / Uniform" },
        { val: "mod_atypia", label: "中度核异型 / 大小不等", en: "Moderate Atypia" },
        { val: "high_atypia", label: "显著多形性 / 高级别异型", en: "Marked Pleomorphism" },
        { val: "ungradable", label: "重影断裂无法判读", en: "Ungradable (Artifact)" }
      ]
    },
    mouse108: {
      name: "跨个体大视野胃癌 3D 连续组织（零样本 Mouse 108）",
      en: "Cross-Subject Large-FOV 3D Gastric Tissue (Zero-Shot Mouse 108)",
      layName: "大视野三维胃癌连续组织样本",
      layEn: "Large-FOV 3D Continuous Tissue",
      defaultMode: "he",
      supportsHE: true,
      channels: [
        { name: "Nuclei (DAPI)", role: "肿瘤细胞核", hex: "#0DD1FF" },
        { name: "Cytoplasm", role: "胞质形态结构", hex: "#FF5C3D" },
        { name: "Autofluor.", role: "组织自发荧光", hex: "#2EDB6B" },
      ],
      legend: [
        { color: "#7c3aed", label: "细胞核 (H)" },
        { color: "#f472b6", label: "胞质/基质 (E)" }
      ],
      diagTitle: "2. 大视野胃黏膜 / 肿瘤组织构筑判读",
      diagEn: "Large-FOV Gastric Mucosal / Tumor Architectural Pattern",
      diagOpts: [
        { val: "ordered_gland", label: "腺体构筑尚规则连续", en: "Ordered Glandular" },
        { val: "disordered_tumor", label: "构筑紊乱 · 肿瘤浸润可辨", en: "Disordered / Invasive" },
        { val: "solid_dense", label: "实性密集肿瘤巢片", en: "Solid Dense Nest" },
        { val: "ungradable", label: "拼接/重建失真无法判读", en: "Ungradable (Artifact)" }
      ]
    }
  };

  function getUnobservedZs(D, provided) {
    if (Array.isArray(provided) && provided.length > 0) return provided;
    const raw = [8, 16, 24, 32, 40].map(z => Math.max(0, Math.min(D - 1, Math.round((z / 48) * D))));
    return [...new Set(raw)];
  }

  function getObservedZs(D, provided) {
    if (Array.isArray(provided) && provided.length > 0) return provided;
    return [4, 12, 20, 28, 36, 44].map(z => Math.max(0, Math.min(D - 1, Math.round((z / 48) * D))));
  }

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6D2B79F5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffleSeeded(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ==================== Volume Streaming Cache (Server + Two-Stage Progressive Static + Live Progress) ====================
  const volCache = new Map();
  const staticFastInflight = new Map();
  const staticFullInflight = new Map();
  let _staticBase = "./data";

  async function fetchBytesWithProgress(url, onProgress) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
    const total = Number(resp.headers.get("Content-Length") || 0);
    if (!resp.body || !resp.body.getReader) {
      const buf = await resp.arrayBuffer();
      if (onProgress) onProgress(buf.byteLength, buf.byteLength, 1);
      return { buf, headers: resp.headers };
    }
    const reader = resp.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      if (onProgress) onProgress(loaded, total || loaded, total > 0 ? Math.min(1, loaded / total) : 0.5);
    }
    const out = new Uint8Array(loaded);
    let pos = 0;
    for (const c of chunks) { out.set(c, pos); pos += c.byteLength; }
    if (onProgress) onProgress(loaded, total || loaded, 1);
    return { buf: out.buffer, headers: resp.headers };
  }

  async function gunzipIfNeeded(arrayBuf) {
    const u8 = new Uint8Array(arrayBuf);
    if (u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("gzip");
      const decomp = new Response(new Blob([u8]).stream().pipeThrough(ds));
      return new Uint8Array(await decomp.arrayBuffer());
    }
    return u8;
  }

  function parseLPF1IntoVol(u8, vol) {
    if (u8.length < 8 || u8[0] !== 76 || u8[1] !== 80 || u8[2] !== 70 || u8[3] !== 49) {
      throw new Error("Invalid LPF1 volume stream");
    }
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const hdrLen = dv.getUint32(4, true);
    const hdr = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hdrLen)));
    let off = 8 + hdrLen;
    const { C, D, H, W, z_list, xz_ys, yz_xs, S3d } = hdr;
    vol.C = C; vol.D = D; vol.H = H; vol.W = W;
    const xyLen = C * H * W;
    for (const z of (z_list || [])) {
      vol.xyMap.set(Number(z), u8.subarray(off, off + xyLen));
      off += xyLen;
    }
    const xzLen = C * D * W;
    for (const y of (xz_ys || [])) {
      vol.xzMap.set(Number(y), u8.subarray(off, off + xzLen));
      off += xzLen;
    }
    const yzLen = C * D * H;
    for (const x of (yz_xs || [])) {
      vol.yzMap.set(Number(x), u8.subarray(off, off + yzLen));
      off += yzLen;
    }
    if (S3d && S3d > 0) {
      const pLen = C * D * S3d * S3d;
      vol.proxy3d = { data: u8.subarray(off, off + pLen), D, S: S3d };
      off += pLen;
    }
    if (hdr.kind === "full") { vol.fullReady = true; vol.fullProgress = 1; }
    return vol;
  }

  async function fetchStaticVolume(volToken, fastOnly = false, onProgress = null) {
    const key = `static:${volToken}`;
    let vol = volCache.get(key);
    if (!vol) {
      if (staticFastInflight.has(volToken)) {
        vol = await staticFastInflight.get(volToken);
      } else {
        const p = (async () => {
          const { buf } = await fetchBytesWithProgress(`${_staticBase}/${encodeURIComponent(volToken)}.fast.bin`, onProgress);
          const raw = await gunzipIfNeeded(buf);
          const v = {
            isProgressive: true,
            volToken,
            fastOnly: !!fastOnly,
            fullReady: !!fastOnly,
            fullProgress: fastOnly ? 1 : 0,
            fullLoaded: 0,
            fullTotal: 0,
            C: 3, D: 48, H: 256, W: 256,
            xyMap: new Map(),
            xzMap: new Map(),
            yzMap: new Map(),
            proxy3d: null,
            _upgradeListeners: [],
            _progressListeners: [],
          };
          parseLPF1IntoVol(raw, v);
          volCache.set(key, v);
          return v;
        })();
        staticFastInflight.set(volToken, p);
        try { vol = await p; } finally { staticFastInflight.delete(volToken); }
      }
    } else if (onProgress) {
      onProgress(1, 1, 1);
    }
    if (!fastOnly && !vol.fullReady) {
      ensureFullVolume(vol).catch(() => {});
    }
    return vol;
  }

  function ensureFullVolume(vol) {
    if (!vol || !vol.isProgressive || vol.fullReady || vol.fastOnly) return Promise.resolve(vol);
    const tok = vol.volToken;
    if (staticFullInflight.has(tok)) return staticFullInflight.get(tok);
    const p = (async () => {
      try {
        const { buf } = await fetchBytesWithProgress(`${_staticBase}/${encodeURIComponent(tok)}.full.bin`, (ld, tot, frac) => {
          vol.fullLoaded = ld; vol.fullTotal = tot; vol.fullProgress = frac;
          vol._progressListeners.forEach(fn => { try { fn(vol, ld, tot, frac); } catch (_) {} });
        });
        const raw = await gunzipIfNeeded(buf);
        parseLPF1IntoVol(raw, vol);
        const cbs = vol._upgradeListeners.splice(0);
        vol._progressListeners.length = 0;
        cbs.forEach(fn => { try { fn(vol); } catch (_) {} });
        return vol;
      } finally {
        staticFullInflight.delete(tok);
      }
    })();
    staticFullInflight.set(tok, p);
    return p;
  }

  function onVolumeUpgraded(vol, cb, progCb = null) {
    if (!vol || !vol.isProgressive || vol.fullReady || vol.fastOnly) return;
    if (cb && !vol._upgradeListeners.includes(cb)) vol._upgradeListeners.push(cb);
    if (progCb && !vol._progressListeners.includes(progCb)) vol._progressListeners.push(progCb);
    ensureFullVolume(vol).catch(() => {});
  }

  function preloadStaticVolume(volToken, withFull = false) {
    if (!volToken) return;
    fetchStaticVolume(volToken, !withFull).then(v => {
      if (withFull && !v.fullReady) ensureFullVolume(v).catch(() => {});
    }).catch(() => {});
  }

  async function loadStaticManifest(url = "./pack_manifest.json") {
    const resp = await fetch(url, { cache: "no-cache" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} loading manifest`);
    return await resp.json();
  }

  function shaTokenLite(str, len = 6) {
    const h1 = hashStr(str).toString(16).padStart(8, "0");
    const h2 = hashStr(str + "|salt2").toString(16).padStart(8, "0");
    return (h1 + h2).slice(0, len).toUpperCase();
  }

  function buildStaticSchedule(manifest, edition, readerId) {
    const ed = (edition === "doctor") ? "doctor" : "public";
    const prefix = ed === "doctor" ? "MD" : "P";
    const rng = mulberry32(hashStr(`${manifest.pack_id}::${ed}::${readerId}`));
    const rois = manifest.rois.slice();
    const tokKey = ed === "doctor" ? "doctor_tokens" : "public_tokens";
    const pairKey = ed === "doctor" ? "doctor_pairs" : "public_pairs";
    const nArms = rois.length ? (rois[0][tokKey] || []).length : 0;

    // Part 1: Balanced Latin-Square Washout Rounds
    const part1 = [];
    for (let rIdx = 0; rIdx < nArms; rIdx++) {
      const shuf = shuffleSeeded(rois, rng);
      for (const roi of shuf) {
        const toks = roi[tokKey] || [];
        if (!toks.length) continue;
        const off = hashStr(`${roi.slot_id}::${ed}::${readerId}`) % toks.length;
        const tok = toks[(rIdx + off) % toks.length];
        const itemId = `${prefix}1-${shaTokenLite(`${ed}:${readerId}:${roi.slot_id}:${tok}:r${rIdx}`, 6)}`;
        part1.push({
          item_id: itemId,
          slot_id: roi.slot_id,
          cohort: roi.cohort,
          target_z: roi.target_z,
          unobserved_zs: roi.unobserved_zs,
          z_obs: roi.z_obs,
          regime_label: roi.regime_label,
          pixel_size_um: roi.pixel_size_um,
          vol_token: tok,
          shape: roi.shape,
          is_qc_repeat: false,
          qc_source_item_id: null,
        });
      }
    }

    // ~10% hidden intra-rater QC repeats at tail (maximum washout)
    const nQc = Math.max(2, Math.round(part1.length * 0.10));
    const firstHalf = part1.slice(0, Math.max(nQc, Math.floor(part1.length / 2)));
    const picked = [];
    const usedSlots = new Set();
    for (const c of firstHalf) {
      if (!usedSlots.has(c.slot_id) && picked.length < nQc) { picked.push(c); usedSlots.add(c.slot_id); }
    }
    for (const c of firstHalf) {
      if (!picked.includes(c) && picked.length < nQc) picked.push(c);
    }
    picked.forEach((src, k) => {
      part1.push(Object.assign({}, src, {
        item_id: `${prefix}1-${shaTokenLite(`QC:${ed}:${readerId}:${src.item_id}:${k}`, 6)}`,
        is_qc_repeat: true,
        qc_source_item_id: src.item_id,
      }));
    });

    // Part 2: Reference-Guided 2AFC with per-reader randomized A/B side
    let part2 = [];
    for (const roi of rois) {
      for (const pr of (roi[pairKey] || [])) {
        const flip = rng() < 0.5;
        const leftTok = flip ? pr.cand_tokens[0] : pr.cand_tokens[1];
        const rightTok = flip ? pr.cand_tokens[1] : pr.cand_tokens[0];
        const itemId = `${prefix}2-${shaTokenLite(`${ed}:${readerId}:${roi.slot_id}:${pr.pair_id}`, 6)}`;
        part2.push({
          item_id: itemId,
          slot_id: roi.slot_id,
          cohort: roi.cohort,
          target_z: roi.target_z,
          unobserved_zs: roi.unobserved_zs,
          z_obs: roi.z_obs,
          regime_label: roi.regime_label,
          pixel_size_um: roi.pixel_size_um,
          ref: { vol_token: pr.ref_token, shape: roi.shape },
          left: { vol_token: leftTok, shape: roi.shape },
          right: { vol_token: rightTok, shape: roi.shape },
        });
      }
    }
    part2 = shuffleSeeded(part2, rng);

    return {
      pack_id: manifest.pack_id,
      edition: ed,
      is_demo: false,
      is_static: true,
      calibration: manifest.calibration || null,
      part1,
      part2,
    };
  }

  async function fetchVolumeFromServer(volToken, onProgress = null) {
    if (volCache.has(volToken)) { if (onProgress) onProgress(1, 1, 1); return volCache.get(volToken); }
    const { buf: ab, headers } = await fetchBytesWithProgress(`${API_BASE}/api/volume/${encodeURIComponent(volToken)}`, onProgress);
    const shapeHdr = (headers.get("X-Volume-Shape") || "3,48,256,256").split(",").map(Number);
    const [C, D, H, W] = shapeHdr;
    const expectedLen = C * D * H * W;
    let buf = new Uint8Array(ab);
    if (buf.length !== expectedLen && buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("gzip");
      const decomp = new Response(new Blob([buf]).stream().pipeThrough(ds));
      buf = new Uint8Array(await decomp.arrayBuffer());
    }
    const vol = { data: buf, C, D, H, W, proxy3d: null };
    volCache.set(volToken, vol);
    return vol;
  }

  function hasCached(key) { return volCache.has(key); }

  // Lightweight fallback synthetic tissue generator (offline preview without server only)
  function synthesizeDemoVolume(seedStr, cohort, arm, D = 48, S = 256) {
    const key = `syn:${seedStr}:${cohort}:${arm}:${D}x${S}`;
    if (volCache.has(key)) return volCache.get(key);
    const rng = mulberry32(hashStr(seedStr + "|" + cohort));
    const HW = S * S, V = D * HW;
    const gt = new Float32Array(3 * V);
    const isH = (cohort === "tripath" || cohort === "f40x_ood" || cohort === "mouse108");
    if (isH) {
      for (let z = 0; z < D; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const idx = z * HW + y * S + x;
        gt[V + idx] = 0.48 + 0.08 * Math.sin(x * 0.07 + y * 0.06 + z * 0.08);
        gt[2 * V + idx] = 0.25;
      }
      for (let g = 0; g < 16; g++) {
        const cx = 24 + rng() * (S - 48), cy = 24 + rng() * (S - 48);
        const vx = (rng() - 0.5) * 0.55, vy = (rng() - 0.5) * 0.55;
        const rad = 11 + rng() * 11;
        for (let z = 0; z < D; z++) {
          const mx = cx + vx * (z - D / 2), my = cy + vy * (z - D / 2);
          const y0 = Math.max(0, Math.floor(my - rad - 7)), y1 = Math.min(S - 1, Math.ceil(my + rad + 7));
          const x0 = Math.max(0, Math.floor(mx - rad - 7)), x1 = Math.min(S - 1, Math.ceil(mx + rad + 7));
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const dx = x - mx, dy = y - my, dist = Math.hypot(dx, dy), idx = z * HW + y * S + x;
            if (dist < rad - 1.5) gt[V + idx] *= 0.08;
            const ring = Math.exp(-Math.pow(dist - (rad + 2.0), 2) / 4.2);
            const beads = 0.58 + 0.42 * Math.sin(Math.atan2(dy, dx) * 14 + z * 0.45);
            gt[idx] = Math.min(1, gt[idx] + 0.88 * ring * beads);
            gt[2 * V + idx] = Math.min(1, gt[2 * V + idx] + 0.45 * ring);
          }
        }
      }
    } else {
      for (let n = 0; n < 140; n++) {
        const cx = 10 + rng() * (S - 20), cy = 10 + rng() * (S - 20), cz = 3 + rng() * (D - 6);
        const tx = (rng() - 0.5) * 0.85, ty = (rng() - 0.5) * 0.85;
        const rx = 2.6 + rng() * 1.4, ry = 2.4 + rng() * 1.4, rz = 4.6 + rng() * 2.5;
        const hasC1 = rng() < 0.36;
        const z0 = Math.max(0, Math.floor(cz - rz * 2)), z1 = Math.min(D - 1, Math.ceil(cz + rz * 2));
        for (let z = z0; z <= z1; z++) {
          const dz = z - cz, mx = cx + tx * dz, my = cy + ty * dz;
          const y0 = Math.max(0, Math.floor(my - ry * 2.4)), y1 = Math.min(S - 1, Math.ceil(my + ry * 2.4));
          const x0 = Math.max(0, Math.floor(mx - rx * 2.4)), x1 = Math.min(S - 1, Math.ceil(mx + rx * 2.4));
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const r2 = Math.pow((x - mx) / rx, 2) + Math.pow((y - my) / ry, 2) + Math.pow(dz / rz, 2);
            if (r2 > 5.0) continue;
            const v = Math.exp(-1.2 * r2), idx = z * HW + y * S + x;
            gt[idx] = Math.min(1, gt[idx] + 0.9 * v);
            if (hasC1) gt[V + idx] = Math.min(1, gt[V + idx] + 0.85 * v);
            if (r2 > 0.7 && r2 < 2.2) gt[2 * V + idx] = Math.min(1, gt[2 * V + idx] + 0.48 * Math.exp(-Math.pow(r2 - 1.25, 2) / 0.25));
          }
        }
      }
    }
    const out = new Uint8Array(3 * V);
    const nrng = mulberry32(hashStr(key + ":n"));
    for (let c = 0; c < 3; c++) {
      for (let z = 0; z < D; z++) {
        const zLo = Math.floor(z / 8) * 8, zHi = Math.min(D - 1, zLo + 8), alpha = (z - zLo) / 8;
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const idx = c * V + z * HW + y * S + x;
          let val = gt[idx];
          if (arm === "arssr" || arm === "calib_mid") {
            const vLo = gt[c * V + zLo * HW + y * S + x], vHi = gt[c * V + zHi * HW + y * S + x];
            val = 0.50 * val + 0.50 * ((1 - alpha) * vLo + alpha * vHi);
          } else if (arm === "care3d" || arm === "calib_low") {
            const vLo = gt[c * V + zLo * HW + y * S + x], vHi = gt[c * V + zHi * HW + y * S + x];
            val = 0.14 * val + 0.86 * ((1 - alpha) * vLo + alpha * vHi);
          } else if (arm === "lapri") {
            val = 0.95 * val + 0.05 * gt[c * V + Math.max(0, z - 1) * HW + y * S + x];
          }
          out[idx] = Math.max(0, Math.min(255, Math.round((val + (nrng() - 0.5) * 0.02) * 255)));
        }
      }
    }
    const vol = { data: out, C: 3, D, H: S, W: S, proxy3d: null };
    volCache.set(key, vol);
    return vol;
  }

  async function resolveVolume(spec, modeOrOnline, onProgress = null) {
    if (modeOrOnline === "static" && spec.vol_token) {
      return fetchStaticVolume(spec.vol_token, !!spec.fast_only, onProgress);
    }
    if ((modeOrOnline === true || modeOrOnline === "server") && spec.vol_token) {
      return fetchVolumeFromServer(spec.vol_token, onProgress);
    }
    if (onProgress) onProgress(1, 1, 1);
    return synthesizeDemoVolume(spec.seed || spec.item_id || "demo", spec.cohort || "cycif", spec.arm || "gt", 48, 256);
  }

  // ==================== Exact Apple Showcase Color Mapping ====================
  function mapPixelRGB(c0, c1, c2, cohort, mode, graySingle = false) {
    if (mode === "ch0" || mode === "ch1" || mode === "ch2") {
      const ci = mode === "ch0" ? 0 : (mode === "ch1" ? 1 : 2);
      const v = ci === 0 ? c0 : (ci === 1 ? c1 : c2);
      if (graySingle) return [v, v, v];
      const col = QUAL_PALETTE[ci];
      return [Math.round(v * col[0]), Math.round(v * col[1]), Math.round(v * col[2])];
    }
    if (mode === "he") {
      let h, e;
      if (cohort === "f40x_ood" || cohort === "mouse108") {
        h = Math.pow(Math.max(0, (c0 / 255 - 0.16) / 0.84), 1.25);
        e = Math.max(0, (c1 / 255 - 0.12) / 0.88) * 0.72;
      } else {
        h = c0 / 255;
        e = cohort === "tripath" ? (c1 / 255) : Math.min(1, (c1 * 0.65 + c2 * 0.65) / 255);
      }
      return [
        Math.min(255, Math.round(250 * Math.exp(-1.55 * h - 0.18 * e))),
        Math.min(255, Math.round(245 * Math.exp(-2.15 * h - 1.15 * e))),
        Math.min(255, Math.round(252 * Math.exp(-0.55 * h - 0.42 * e)))
      ];
    }
    // Composite mode — exact Apple Showcase multi-channel transfer curves!
    const p0 = QUAL_PALETTE[0], p1 = QUAL_PALETTE[1], p2 = QUAL_PALETTE[2];
    let v0 = c0 / 255, v1 = c1 / 255, v2 = c2 / 255;
    if (cohort === "tripath") {
      return [
        Math.min(255, Math.round((v0 * p0[0] + v1 * p1[0]) * 255)),
        Math.min(255, Math.round((v0 * p0[1] + v1 * p1[1]) * 255)),
        Math.min(255, Math.round((v0 * p0[2] + v1 * p1[2]) * 255)),
      ];
    }
    if (cohort === "mouse108") {
      v0 = Math.pow(Math.max(0, (v0 - 0.14) / 0.86), 1.25) * 0.96;
      v1 = Math.pow(Math.max(0, (v1 - 0.24) / 0.76), 1.45) * 0.62;
      v2 = Math.pow(Math.max(0, (v2 - 0.28) / 0.72), 1.60) * 0.22;
    } else if (cohort === "f40x_ood") {
      v0 = Math.pow(Math.max(0, (v0 - 0.12) / 0.88), 1.32) * 0.90;
      v1 = Math.pow(Math.max(0, (v1 - 0.14) / 0.86), 1.24) * 0.76;
      v2 = Math.pow(Math.max(0, (v2 - 0.18) / 0.82), 1.45) * 0.30;
    }
    return [
      Math.min(255, Math.round((v0 * p0[0] + v1 * p1[0] + v2 * p2[0]) * 255)),
      Math.min(255, Math.round((v0 * p0[1] + v1 * p1[1] + v2 * p2[1]) * 255)),
      Math.min(255, Math.round((v0 * p0[2] + v1 * p1[2] + v2 * p2[2]) * 255)),
    ];
  }

  // ==================== Retina Canvas Sizing & Geometry ====================
  function ensureCanvasDPR(canvas, cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(80, Math.round(cssW || canvas.clientWidth || 320));
    const h = Math.max(48, Math.round(cssH || canvas.clientHeight || w));
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    return dpr;
  }

  function getZoomViewportXY(W, H, cx, cy, zoom2x) {
    if (!zoom2x) return { sx: 0, sy: 0, sw: W, sh: H };
    const sw = W / 2, sh = H / 2;
    return {
      sx: Math.max(0, Math.min(W - sw, cx - sw / 2)),
      sy: Math.max(0, Math.min(H - sh, cy - sh / 2)),
      sw, sh
    };
  }

  function canvasToVolumeXY(canvas, volObj, clientX, clientY, cx, cy, zoom2x) {
    const r = canvas.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
    const v = Math.max(0, Math.min(1, (clientY - r.top) / Math.max(1, r.height)));
    const vp = getZoomViewportXY(volObj.W, volObj.H, cx, cy, zoom2x);
    return {
      x: Math.max(0, Math.min(volObj.W - 1, Math.round(vp.sx + u * vp.sw))),
      y: Math.max(0, Math.min(volObj.H - 1, Math.round(vp.sy + v * vp.sh)))
    };
  }

  function canvasToVolumeOrtho(canvas, volObj, clientX, clientY, axis, otherPos, zoom2x) {
    const r = canvas.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
    const v = Math.max(0, Math.min(1, (clientY - r.top) / Math.max(1, r.height)));
    const span = (axis === "xz") ? volObj.W : volObj.H;
    let posU;
    if (zoom2x) {
      const sw = span / 2, sx = Math.max(0, Math.min(span - sw, otherPos - sw / 2));
      posU = sx + u * sw;
    } else {
      posU = u * span;
    }
    return {
      u: Math.max(0, Math.min(span - 1, Math.round(posU))),
      z: Math.max(0, Math.min(volObj.D - 1, Math.round(v * (volObj.D - 1))))
    };
  }

  function canvasToVolumeXZ(canvas, volObj, clientX, clientY, cx, zoom2x) {
    const p = canvasToVolumeOrtho(canvas, volObj, clientX, clientY, "xz", cx, zoom2x);
    return { x: p.u, z: p.z };
  }

  const _scratch = {};
  function getScratch(tag, w, h) {
    let s = _scratch[tag];
    if (!s || s.w !== w || s.h !== h) {
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      s = _scratch[tag] = { c, ctx, img: ctx.createImageData(w, h), w, h };
    }
    return s;
  }

  // Exact Apple Showcase rounded translucent scale bar
  function drawScaleBar(ctx, cw, ch, origW, pixelSizeUm, zoom2x, dpr, compact = false) {
    if (cw < 160 * dpr) return;
    let barW, barLbl;
    if (pixelSizeUm && pixelSizeUm > 0) {
      const fovUm = origW * pixelSizeUm;
      const cands = [5, 10, 20, 25, 50, 100, 200, 250, 500];
      let best = cands[0], bestDiff = Infinity;
      for (const c of cands) {
        const diff = Math.abs(c - fovUm * 0.22);
        if (diff < bestDiff) { bestDiff = diff; best = c; }
      }
      barW = Math.max(24 * dpr, Math.min(Math.round(cw * 0.40), Math.round((best / fovUm) * cw)));
      barLbl = `${best} µm`;
    } else {
      barW = Math.round(cw * 0.20);
      barLbl = zoom2x ? "25 µm" : "50 µm";
    }
    const padX = (compact ? 8 : 12) * dpr;
    const padY = (compact ? 8 : 12) * dpr;
    const barH = (compact ? 2.5 : 3.2) * dpr;
    const x1 = cw - padX;
    const x0 = x1 - barW;
    const y0 = ch - padY - barH;
    ctx.save();
    const scrimW = Math.max(barW + 14 * dpr, (compact ? 46 : 62) * dpr);
    const scrimH = (compact ? 22 : 28) * dpr;
    ctx.fillStyle = "rgba(8, 9, 13, 0.68)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x1 - scrimW + 7 * dpr, ch - scrimH - padY + 4 * dpr, scrimW, scrimH, 6 * dpr);
    else ctx.rect(x1 - scrimW + 7 * dpr, ch - scrimH - padY + 4 * dpr, scrimW, scrimH);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x0, y0, barW, barH);
    ctx.font = `600 ${(compact ? 10 : 12) * dpr}px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(barLbl, x0 + barW / 2, y0 - 3 * dpr);
    ctx.restore();
  }

  function drawCanvasLoadingProgress(canvas, dpr, isLight, title, volObj) {
    const ctx = canvas.getContext("2d");
    const cw = canvas.width, ch = canvas.height;
    ctx.fillStyle = isLight ? "#F8F8FA" : "#08090C";
    ctx.fillRect(0, 0, cw, ch);
    const pct = Math.max(4, Math.min(100, Math.round((volObj && volObj.fullProgress || 0) * 100)));
    const bw = Math.min(cw * 0.62, 220 * dpr), bh = 6 * dpr;
    const bx = (cw - bw) * 0.5, by = ch * 0.5 + 8 * dpr;
    ctx.fillStyle = isLight ? "#1D1D1F" : "#F5F5F7";
    ctx.font = `600 ${12.5 * dpr}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.fillText(title, cw * 0.5, by - 10 * dpr);
    ctx.fillStyle = isLight ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.16)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 3 * dpr); else ctx.rect(bx, by, bw, bh);
    ctx.fill();
    ctx.fillStyle = "#0071E3";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bw * (pct / 100), bh, 3 * dpr); else ctx.rect(bx, by, bw * (pct / 100), bh);
    ctx.fill();
    const kbTxt = (volObj && volObj.fullTotal > 0)
      ? `${pct}% · ${(volObj.fullLoaded / 1024 / 1024).toFixed(2)} / ${(volObj.fullTotal / 1024 / 1024).toFixed(2)} MB`
      : `${pct}%`;
    ctx.fillStyle = isLight ? "#6E6E73" : "#A1A1A6";
    ctx.font = `500 ${11 * dpr}px "SF Mono", ui-monospace, Menlo, monospace`;
    ctx.textBaseline = "top";
    ctx.fillText(kbTxt, cw * 0.5, by + 10 * dpr);
  }

  function drawXY(canvas, volObj, z, cx, cy, cohort, mode, zoom2x, showCrosshair, pixelSizeUm, opts = {}) {
    const dpr = ensureCanvasDPR(canvas, opts.cssW, opts.cssH);
    const { D, H, W } = volObj;
    const zi = Math.max(0, Math.min(D - 1, z));
    const gray = !!opts.graySingle;
    let srcCanvas, srcW = W, srcH = H;

    if (volObj.isProgressive) {
      const exactSlice = volObj.xyMap.get(zi);
      if (exactSlice) {
        const HW = H * W, sc = getScratch("xy", W, H), dst = sc.img.data;
        for (let i = 0; i < HW; i++) {
          const [r, g, b] = mapPixelRGB(exactSlice[i], exactSlice[HW + i], exactSlice[2 * HW + i], cohort, mode, gray);
          const p = i * 4; dst[p] = r; dst[p + 1] = g; dst[p + 2] = b; dst[p + 3] = 255;
        }
        sc.ctx.putImageData(sc.img, 0, 0);
        srcCanvas = sc.c;
      } else {
        // STRICT INTEGRITY: NEVER fall back to blurry 84x84 proxy or a wrong Z slice!
        // Show crisp live progress bar until native 256x256 lossless slice finishes downloading.
        drawCanvasLoadingProgress(canvas, dpr, mode === "he", `正在加载原生高清非输入层 z* = ${zi}…`, volObj);
        const cb = opts.onUpgrade || null;
        onVolumeUpgraded(volObj, cb, () => drawCanvasLoadingProgress(canvas, dpr, mode === "he", `正在加载原生高清非输入层 z* = ${zi}…`, volObj));
        return;
      }
    } else {
      const { data } = volObj, HW = H * W, V = D * HW;
      const sc = getScratch("xy", W, H), dst = sc.img.data;
      const zBase = zi * HW;
      for (let i = 0; i < HW; i++) {
        const [r, g, b] = mapPixelRGB(data[zBase + i], data[V + zBase + i], data[2 * V + zBase + i], cohort, mode, gray);
        const p = i * 4; dst[p] = r; dst[p + 1] = g; dst[p + 2] = b; dst[p + 3] = 255;
      }
      sc.ctx.putImageData(sc.img, 0, 0);
      srcCanvas = sc.c;
    }

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const vp = getZoomViewportXY(W, H, cx, cy, zoom2x);
    const sx = (vp.sx / W) * srcW, sy = (vp.sy / H) * srcH;
    const sw = (vp.sw / W) * srcW, sh = (vp.sh / H) * srcH;
    ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

    if (showCrosshair) {
      const px = ((cx - vp.sx) / vp.sw) * canvas.width;
      const py = ((cy - vp.sy) / vp.sh) * canvas.height;
      ctx.save();
      ctx.strokeStyle = "rgba(41, 151, 255, 0.55)";
      ctx.lineWidth = 1.1 * dpr;
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.beginPath();
      ctx.moveTo(px, 0); ctx.lineTo(px, canvas.height);
      ctx.moveTo(0, py); ctx.lineTo(canvas.width, py);
      ctx.stroke();
      ctx.restore();
    }

    if (opts.scaleBar !== false) {
      drawScaleBar(ctx, canvas.width, canvas.height, vp.sw, pixelSizeUm, zoom2x, dpr, !!opts.compactBar);
    }
  }

  function drawOrtho(canvas, volObj, axis, cutPos, curZ, otherPos, cohort, mode, zoom2x, opts = {}) {
    const dpr = ensureCanvasDPR(canvas, opts.cssW, opts.cssH || 112);
    const { D, H, W } = volObj, span = (axis === "xz") ? W : H;
    const cPos = Math.max(0, Math.min((axis === "xz" ? H : W) - 1, cutPos));
    const gray = !!opts.graySingle;
    let srcCanvas, srcSpan = span;

    if (volObj.isProgressive) {
      const planeMap = (axis === "xz") ? volObj.xzMap : volObj.yzMap;
      let bestK = null, bestDiff = Infinity;
      for (const k of planeMap.keys()) {
        const diff = Math.abs(k - cPos);
        if (diff < bestDiff) { bestDiff = diff; bestK = k; }
      }
      if (bestK !== null) {
        const plane = planeMap.get(bestK), plSize = D * span;
        const sc = getScratch("ortho", span, D), dst = sc.img.data;
        for (let i = 0; i < plSize; i++) {
          const [r, g, b] = mapPixelRGB(plane[i], plane[plSize + i], plane[2 * plSize + i], cohort, mode, gray);
          const p = i * 4; dst[p] = r; dst[p + 1] = g; dst[p + 2] = b; dst[p + 3] = 255;
        }
        sc.ctx.putImageData(sc.img, 0, 0);
        srcCanvas = sc.c;
      } else if (volObj.proxy3d) {
        const { data: pdata, S } = volObj.proxy3d, pHW = S * S, pV = D * pHW;
        const pc = Math.max(0, Math.min(S - 1, Math.round((cPos / Math.max(1, (axis === "xz" ? H : W) - 1)) * (S - 1))));
        const sc = getScratch("ortho_p", S, D), dst = sc.img.data;
        for (let z = 0; z < D; z++) for (let u = 0; u < S; u++) {
          const idx = (axis === "xz") ? (z * pHW + pc * S + u) : (z * pHW + u * S + pc);
          const [r, g, b] = mapPixelRGB(pdata[idx], pdata[pV + idx], pdata[2 * pV + idx], cohort, mode, gray);
          const p = (z * S + u) * 4; dst[p] = r; dst[p + 1] = g; dst[p + 2] = b; dst[p + 3] = 255;
        }
        sc.ctx.putImageData(sc.img, 0, 0);
        srcCanvas = sc.c; srcSpan = S;
      }
    } else {
      const { data } = volObj, HW = H * W, V = D * HW;
      const sc = getScratch("ortho", span, D), dst = sc.img.data;
      for (let z = 0; z < D; z++) for (let u = 0; u < span; u++) {
        const idx = (axis === "xz") ? (z * HW + cPos * W + u) : (z * HW + u * W + cPos);
        const [r, g, b] = mapPixelRGB(data[idx], data[V + idx], data[2 * V + idx], cohort, mode, gray);
        const p = (z * span + u) * 4; dst[p] = r; dst[p + 1] = g; dst[p + 2] = b; dst[p + 3] = 255;
      }
      sc.ctx.putImageData(sc.img, 0, 0);
      srcCanvas = sc.c;
    }

    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let uNorm = otherPos / span;
    if (zoom2x) {
      const sw = span / 2, sx = Math.max(0, Math.min(span - sw, otherPos - sw / 2));
      ctx.drawImage(srcCanvas, (sx / span) * srcSpan, 0, (sw / span) * srcSpan, D, 0, 0, canvas.width, canvas.height);
      uNorm = (otherPos - sx) / sw;
    } else {
      ctx.drawImage(srcCanvas, 0, 0, canvas.width, canvas.height);
    }

    // Unified Amber-Orange input-layer markers (z_obs) — high-contrast on BOTH brightfield H&E and dark fluorescence!
    const zObs = getObservedZs(D, opts.zObs);
    const isLight = (mode === "he");
    ctx.save();
    for (const zo of zObs) {
      const y = ((zo + 0.5) / D) * canvas.height;
      // Subtle full-width reference hairline across XZ/YZ so input planes are unmistakably marked
      ctx.strokeStyle = isLight ? "rgba(217, 119, 6, 0.42)" : "rgba(255, 159, 10, 0.38)";
      ctx.lineWidth = 1.0 * dpr;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
      // Bold solid amber ticks on BOTH left and right edges
      ctx.strokeStyle = isLight ? "#D97706" : "#FF9F0A";
      ctx.lineWidth = 2.4 * dpr;
      ctx.beginPath();
      ctx.moveTo(0, y); ctx.lineTo(10 * dpr, y);
      ctx.moveTo(canvas.width - 10 * dpr, y); ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    // Bold Apple Blue dashed line at strictly non-input z*
    const py = ((curZ + 0.5) / D) * canvas.height;
    ctx.strokeStyle = isLight ? "#0071E3" : "#2997FF";
    ctx.lineWidth = 1.75 * dpr;
    ctx.setLineDash([5 * dpr, 3 * dpr]);
    ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(canvas.width, py); ctx.stroke();

    if (opts.showVertLine !== false) {
      const px = uNorm * canvas.width;
      ctx.setLineDash([]);
      ctx.strokeStyle = isLight ? "rgba(29, 29, 31, 0.28)" : "rgba(255, 255, 255, 0.35)";
      ctx.lineWidth = 1.0 * dpr;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, canvas.height); ctx.stroke();
    }

    // Crisp micro-legend pill in top-left of XZ/YZ strip
    if (!opts.hideLegend && canvas.width >= 210 * dpr) {
      ctx.setLineDash([]);
      const compact = canvas.width < 320 * dpr;
      const lx = 7 * dpr, ly = 6 * dpr;
      const fs = (compact ? 9.5 : 10.5) * dpr;
      ctx.font = `600 ${fs}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      const txt1 = compact ? "输入层" : "输入层 z_obs";
      const txt2 = compact ? "非输入 z*" : "当前非输入 z*";
      const w1 = ctx.measureText(txt1).width, w2 = ctx.measureText(txt2).width;
      const padH = 7 * dpr, boxH = 18 * dpr;
      const boxW = padH + 14 * dpr + w1 + 10 * dpr + 14 * dpr + w2 + padH;
      ctx.fillStyle = "rgba(12, 13, 18, 0.72)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, ly, boxW, boxH, 9 * dpr);
      else ctx.rect(lx, ly, boxW, boxH);
      ctx.fill();
      let cxL = lx + padH;
      const midY = ly + boxH * 0.5;
      // Orange solid swatch
      ctx.strokeStyle = "#FF9F0A"; ctx.lineWidth = 2.0 * dpr;
      ctx.beginPath(); ctx.moveTo(cxL, midY); ctx.lineTo(cxL + 10 * dpr, midY); ctx.stroke();
      cxL += 14 * dpr;
      ctx.fillStyle = "#F5F5F7"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(txt1, cxL, midY + 0.5 * dpr);
      cxL += w1 + 10 * dpr;
      // Blue dashed swatch
      ctx.strokeStyle = "#2997FF"; ctx.lineWidth = 1.8 * dpr; ctx.setLineDash([3 * dpr, 2 * dpr]);
      ctx.beginPath(); ctx.moveTo(cxL, midY); ctx.lineTo(cxL + 10 * dpr, midY); ctx.stroke();
      ctx.setLineDash([]);
      cxL += 14 * dpr;
      ctx.fillText(txt2, cxL, midY + 0.5 * dpr);
    }
    ctx.restore();
  }

  // ==================== Apple Non-Input Axial Sampling Proof Ribbon SVG ====================
  function renderAxialRibbonSVG(svgEl, capEl, D, zObsRaw, unobsZsRaw, curZ, pixelSizeUm, regimeLabel) {
    if (!svgEl) return;
    const zObs = getObservedZs(D, zObsRaw);
    const unobs = getUnobservedZs(D, unobsZsRaw);
    const padL = 8, padR = 8, W = 176, trackW = W - padL - padR;
    const xOf = z => padL + (Math.max(0, Math.min(D - 1, z)) / Math.max(1, D - 1)) * trackW;
    let html = `<line x1="${padL}" y1="13" x2="${W - padR}" y2="13" stroke="#D1D1D6" stroke-width="2" stroke-linecap="round"/>`;
    zObs.forEach(z => {
      const x = xOf(z).toFixed(1);
      html += `<line x1="${x}" y1="5.5" x2="${x}" y2="20.5" stroke="#E08600" stroke-width="2.1" stroke-linecap="round"/>`;
    });
    unobs.forEach(zq => {
      if (zq === curZ) return;
      const x = xOf(zq).toFixed(1);
      html += `<circle cx="${x}" cy="13" r="2.8" fill="#FFFFFF" stroke="#0071E3" stroke-width="1.2"/>`;
    });
    const xq = xOf(curZ).toFixed(1);
    html += `<circle cx="${xq}" cy="13" r="6" fill="rgba(0,113,227,0.18)"/>`;
    html += `<polygon points="${xq},5.5 ${Number(xq) + 4.5},13 ${xq},20.5 ${Number(xq) - 4.5},13" fill="#0071E3" stroke="#FFFFFF" stroke-width="1.1"/>`;
    svgEl.innerHTML = html;

    if (capEl) {
      let nearest = zObs[0], minDz = Infinity;
      for (const zo of zObs) {
        const d = Math.abs(curZ - zo);
        if (d < minDz) { minDz = d; nearest = zo; }
      }
      const umPart = (pixelSizeUm && pixelSizeUm > 0) ? ` ≈ ${(minDz * pixelSizeUm).toFixed(1)} µm` : "";
      const regPart = regimeLabel ? `${regimeLabel} · ` : "";
      capEl.textContent = "";
      const s1 = document.createTextNode(`${regPart}`);
      const oTag = document.createElement("span");
      oTag.style.cssText = "color:#C96A00;font-weight:650;";
      oTag.textContent = `橙线=输入层(${zObs.length}层)`;
      const sep = document.createTextNode(" · ");
      const b = document.createElement("strong");
      b.textContent = `蓝菱形=非输入切面 z* = ${curZ}`;
      const s2 = document.createTextNode(`（距最近输入层 z = ${nearest.toFixed(1)} 相距 ${minDz.toFixed(1)} 层${umPart}）`);
      capEl.append(s1, oTag, sep, b, s2);
    }
  }

  // ==================== Interactive Rotatable 3D Volume Ray-Caster ====================
  function ensureProxy3D(volObj) {
    if (volObj.proxy3d) return volObj.proxy3d;
    const { data, D, H, W } = volObj;
    const S = 88;
    const HW = H * W, V = D * HW;
    const pHW = S * S, pV = D * pHW;
    const out = new Uint8Array(3 * pV);
    const yStarts = new Int32Array(S), yEnds = new Int32Array(S);
    const xStarts = new Int32Array(S), xEnds = new Int32Array(S);
    for (let p = 0; p < S; p++) {
      yStarts[p] = Math.floor(p * H / S);
      yEnds[p] = Math.max(yStarts[p] + 1, Math.min(H, Math.floor((p + 1) * H / S)));
      xStarts[p] = Math.floor(p * W / S);
      xEnds[p] = Math.max(xStarts[p] + 1, Math.min(W, Math.floor((p + 1) * W / S)));
    }
    for (let z = 0; z < D; z++) {
      const srcZ = z * HW, dstZ = z * pHW;
      for (let py = 0; py < S; py++) {
        const y0 = yStarts[py], y1 = yEnds[py];
        for (let px = 0; px < S; px++) {
          const x0 = xStarts[px], x1 = xEnds[px];
          let s0 = 0, s1 = 0, s2 = 0, cnt = 0;
          for (let sy = y0; sy < y1; sy++) {
            const row = srcZ + sy * W;
            for (let sx = x0; sx < x1; sx++) {
              const si = row + sx;
              s0 += data[si]; s1 += data[V + si]; s2 += data[2 * V + si];
              cnt++;
            }
          }
          const di = dstZ + py * S + px, inv = 1 / cnt;
          out[di] = (s0 * inv + 0.5) | 0;
          out[pV + di] = (s1 * inv + 0.5) | 0;
          out[2 * pV + di] = (s2 * inv + 0.5) | 0;
        }
      }
    }
    volObj.proxy3d = { data: out, D, S };
    return volObj.proxy3d;
  }

  function drawVolume3D(canvas, volObj, yawDeg, pitchDeg, cohort, mode, sliceHighlightZ = -1, opts = {}) {
    const dpr = ensureCanvasDPR(canvas, opts.cssW, opts.cssH);
    const isHE = (mode === "he");
    if (volObj.isProgressive && !volObj.proxy3d) {
      drawCanvasLoadingProgress(canvas, dpr, isHE, "正在加载高清 3D 体渲染数据…", volObj);
      const cb = opts.onUpgrade || null;
      onVolumeUpgraded(volObj, cb, () => drawCanvasLoadingProgress(canvas, dpr, isHE, "正在加载高清 3D 体渲染数据…", volObj));
      return;
    }
    const proxy = ensureProxy3D(volObj);
    const { data, D, S } = proxy;
    const pHW = S * S, pV = D * pHW;
    const gray = !!opts.graySingle;

    const rw = opts.highRes ? 200 : 168, rh = rw;
    const sc = getScratch("v3d", rw, rh), dst = sc.img.data;

    const hz = 0.68;
    const yaw = (yawDeg * Math.PI) / 180, pitch = (pitchDeg * Math.PI) / 180;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    const rx = cy, ry = sy, rz = 0;
    const ux = -sy * sp, uy = cy * sp, uz = cp;
    const fx = sy * cp, fy = -cy * cp, fz = sp;

    const invFx = Math.abs(fx) > 1e-6 ? 1 / fx : 1e9;
    const invFy = Math.abs(fy) > 1e-6 ? 1 / fy : 1e9;
    const invFz = Math.abs(fz) > 1e-6 ? 1 / fz : 1e9;

    const scale = 1.54;
    const nSteps = 48;

    for (let py = 0; py < rh; py++) {
      const ny = (0.5 - py / (rh - 1)) * 2 * scale;
      for (let px = 0; px < rw; px++) {
        const nx = (px / (rw - 1) - 0.5) * 2 * scale;
        const ox = nx * rx + ny * ux;
        const oy = nx * ry + ny * uy;
        const oz = nx * rz + ny * uz;

        let t1 = (-1 - ox) * invFx, t2 = (1 - ox) * invFx;
        let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2);
        t1 = (-1 - oy) * invFy; t2 = (1 - oy) * invFy;
        tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));
        t1 = (-hz - oz) * invFz; t2 = (hz - oz) * invFz;
        tmin = Math.max(tmin, Math.min(t1, t2)); tmax = Math.min(tmax, Math.max(t1, t2));

        const p = (py * rw + px) * 4;
        if (tmax <= tmin) {
          if (isHE) { dst[p] = 248; dst[p + 1] = 248; dst[p + 2] = 250; dst[p + 3] = 255; }
          else { dst[p] = 8; dst[p + 1] = 9; dst[p + 2] = 12; dst[p + 3] = 255; }
          continue;
        }

        const dt = (tmax - tmin) / nSteps;
        if (isHE) {
          let odH = 0, odE = 0;
          const isBf = (cohort === "f40x_ood" || cohort === "mouse108");
          for (let s = 0; s < nSteps; s++) {
            const t = tmin + (s + 0.5) * dt;
            const vx = ox + t * fx, vy = oy + t * fy, vz = oz + t * fz;
            const ix = Math.max(0, Math.min(S - 1, ((vx + 1) * 0.5 * (S - 1) + 0.5) | 0));
            const iy = Math.max(0, Math.min(S - 1, ((vy + 1) * 0.5 * (S - 1) + 0.5) | 0));
            const iz = Math.max(0, Math.min(D - 1, (((vz / hz) + 1) * 0.5 * (D - 1) + 0.5) | 0));
            const idx = iz * pHW + iy * S + ix;
            if (isBf) {
              const c0 = Math.pow(Math.max(0, (data[idx] / 255 - 0.28) / 0.72), 1.35);
              const c1 = Math.max(0, (data[pV + idx] / 255 - 0.30) / 0.70) * 0.65;
              odH += c0 * dt * 1.35;
              odE += c1 * dt * 0.55;
            } else {
              const c0 = data[idx] / 255;
              const c1 = (cohort === "tripath" ? data[pV + idx] : (data[pV + idx] * 0.65 + data[2 * pV + idx] * 0.65)) / 255;
              if (c0 > 0.14) odH += (c0 - 0.10) * dt * 1.20;
              if (c1 > 0.18) odE += (c1 - 0.14) * dt * 0.60;
            }
            if (odH > 3.5) break;
          }
          dst[p]     = Math.max(0, Math.min(255, Math.round(248 * Math.exp(-1.50 * odH - 0.22 * odE))));
          dst[p + 1] = Math.max(0, Math.min(255, Math.round(244 * Math.exp(-2.10 * odH - 1.05 * odE))));
          dst[p + 2] = Math.max(0, Math.min(255, Math.round(251 * Math.exp(-0.55 * odH - 0.38 * odE))));
          dst[p + 3] = 255;
        } else if (cohort === "imc" || cohort === "f40x_ood" || cohort === "mouse108") {
          // Front-to-back alpha-composited shaded volume rendering (zero whiteout on dense tissues!)
          let T = 1.0, wSum = 1e-4, a0 = 0, a1 = 0, a2 = 0;
          for (let s = 0; s < nSteps; s++) {
            const frac = s / (nSteps - 1);
            const shade = 1.05 - 0.50 * frac;
            const t = tmin + (s + 0.5) * dt;
            const vx = ox + t * fx, vy = oy + t * fy, vz = oz + t * fz;
            const ix = Math.max(0, Math.min(S - 1, ((vx + 1) * 0.5 * (S - 1) + 0.5) | 0));
            const iy = Math.max(0, Math.min(S - 1, ((vy + 1) * 0.5 * (S - 1) + 0.5) | 0));
            const iz = Math.max(0, Math.min(D - 1, (((vz / hz) + 1) * 0.5 * (D - 1) + 0.5) | 0));
            const idx = iz * pHW + iy * S + ix;
            const v0 = data[idx], v1 = data[pV + idx], v2 = data[2 * pV + idx];
            const sig = Math.max(v0, v1, v2) / 255;
            const alpha = Math.max(0, Math.min(0.32, (sig - 0.06) * 0.24));
            if (alpha > 0.002) {
              const w = T * alpha * shade;
              a0 += w * v0; a1 += w * v1; a2 += w * v2; wSum += w;
              T *= (1 - alpha);
              if (T < 0.04) break;
            }
          }
          const cov = Math.max(0, Math.min(1, 1 - T));
          const [r, g, b] = mapPixelRGB((a0 / wSum) * cov, (a1 / wSum) * cov, (a2 / wSum) * cov, cohort, mode, gray);
          dst[p] = r; dst[p + 1] = g; dst[p + 2] = b; dst[p + 3] = 255;
        } else {
          let m0 = 0, m1 = 0, m2 = 0, acc0 = 0, acc1 = 0, acc2 = 0;
          for (let s = 0; s < nSteps; s++) {
            const frac = s / (nSteps - 1);
            const depthCue = 1.0 - 0.28 * frac;
            const t = tmin + (s + 0.5) * dt;
            const vx = ox + t * fx, vy = oy + t * fy, vz = oz + t * fz;
            const ix = Math.max(0, Math.min(S - 1, ((vx + 1) * 0.5 * (S - 1) + 0.5) | 0));
            const iy = Math.max(0, Math.min(S - 1, ((vy + 1) * 0.5 * (S - 1) + 0.5) | 0));
            const iz = Math.max(0, Math.min(D - 1, (((vz / hz) + 1) * 0.5 * (D - 1) + 0.5) | 0));
            const idx = iz * pHW + iy * S + ix;
            const v0 = data[idx] * depthCue, v1 = data[pV + idx] * depthCue, v2 = data[2 * pV + idx] * depthCue;
            if (v0 > m0) m0 = v0;
            if (v1 > m1) m1 = v1;
            if (v2 > m2) m2 = v2;
            acc0 += v0; acc1 += v1; acc2 += v2;
          }
          const k0 = Math.min(255, m0 * 0.86 + (acc0 / nSteps) * 0.36);
          const k1 = Math.min(255, m1 * 0.86 + (acc1 / nSteps) * 0.36);
          const k2 = Math.min(255, m2 * 0.86 + (acc2 / nSteps) * 0.36);
          const [r, g, b] = mapPixelRGB(k0, k1, k2, cohort, mode, gray);
          dst[p] = r; dst[p + 1] = g; dst[p + 2] = b; dst[p + 3] = 255;
        }
      }
    }
    sc.ctx.putImageData(sc.img, 0, 0);

    const ctx = canvas.getContext("2d");
    const cw = canvas.width, ch = canvas.height;
    const sq = Math.min(cw, ch), ox0 = (cw - sq) * 0.5, oy0 = (ch - sq) * 0.5;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = isHE ? "#F8F8FA" : "#08090C";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(sc.c, ox0, oy0, sq, sq);

    const proj = (x, y, z) => {
      const u = x * rx + y * ry + z * rz;
      const v = x * ux + y * uy + z * uz;
      return [ox0 + (u / (2 * scale) + 0.5) * sq, oy0 + (0.5 - v / (2 * scale)) * sq];
    };
    const corners = [
      [-1, -1, -hz], [1, -1, -hz], [1, 1, -hz], [-1, 1, -hz],
      [-1, -1,  hz], [1, -1,  hz], [1, 1,  hz], [-1, 1,  hz]
    ].map(c => proj(c[0], c[1], c[2]));
    const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];

    ctx.save();
    ctx.strokeStyle = isHE ? "rgba(60, 60, 67, 0.35)" : "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 1.0 * dpr;
    edges.forEach(([a, b], idx) => {
      if (idx === 8) {
        ctx.save();
        ctx.strokeStyle = "#FF9F0A";
        ctx.lineWidth = 1.8 * dpr;
        ctx.beginPath(); ctx.moveTo(corners[a][0], corners[a][1]); ctx.lineTo(corners[b][0], corners[b][1]); ctx.stroke();
        const midX = (corners[a][0] + corners[b][0]) * 0.5;
        const midY = (corners[a][1] + corners[b][1]) * 0.5;
        const zx = midX < 20 * dpr ? midX + 6 * dpr : Math.min(cw - 16 * dpr, midX - 13 * dpr);
        const zy = Math.max(14 * dpr, Math.min(ch - 6 * dpr, midY + 4 * dpr));
        ctx.fillStyle = "#FF9F0A"; ctx.font = `700 ${11 * dpr}px -apple-system, sans-serif`;
        ctx.fillText("Z", zx, zy);
        ctx.restore();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(corners[a][0], corners[a][1]); ctx.lineTo(corners[b][0], corners[b][1]); ctx.stroke();
    });

    // Draw observed input-plane rings & Z-axis dots (z_obs) in Amber-Orange so input locations are explicit in 3D!
    const zObs3d = (opts.showZObs === false) ? [] : getObservedZs(D, opts.zObs);
    for (const zo of zObs3d) {
      const zN = ((zo / Math.max(1, D - 1)) * 2 - 1) * hz;
      const oRing = [[-1, -1, zN], [1, -1, zN], [1, 1, zN], [-1, 1, zN]].map(c => proj(c[0], c[1], c[2]));
      ctx.strokeStyle = isHE ? "rgba(217, 119, 6, 0.42)" : "rgba(255, 159, 10, 0.38)";
      ctx.lineWidth = 0.95 * dpr;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(oRing[0][0], oRing[0][1]);
      for (let i = 1; i <= 4; i++) ctx.lineTo(oRing[i % 4][0], oRing[i % 4][1]);
      ctx.stroke();
      // Crisp glowing dot on the orange Z-axis edge
      ctx.fillStyle = isHE ? "#D97706" : "#FF9F0A";
      ctx.beginPath();
      ctx.arc(oRing[0][0], oRing[0][1], 3.1 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isHE ? "#FFFFFF" : "#08090C";
      ctx.lineWidth = 0.9 * dpr;
      ctx.stroke();
    }

    if (sliceHighlightZ >= 0 && sliceHighlightZ < D) {
      const zNorm = ((sliceHighlightZ / Math.max(1, D - 1)) * 2 - 1) * hz;
      const ring = [[-1, -1, zNorm], [1, -1, zNorm], [1, 1, zNorm], [-1, 1, zNorm]].map(c => proj(c[0], c[1], c[2]));
      ctx.strokeStyle = isHE ? "#0071E3" : "#2997FF";
      ctx.lineWidth = 1.55 * dpr;
      ctx.setLineDash([4 * dpr, 3 * dpr]);
      ctx.beginPath();
      ctx.moveTo(ring[0][0], ring[0][1]);
      for (let i = 1; i <= 4; i++) ctx.lineTo(ring[i % 4][0], ring[i % 4][1]);
      ctx.stroke();
    }

    // Compact 3D Legend Pill (bottom-left) so orange input planes vs blue non-input z* are crystal clear
    if (zObs3d.length && !opts.hideLegend && cw >= 240 * dpr) {
      ctx.setLineDash([]);
      const compact = cw < 360 * dpr;
      const fs = (compact ? 9.5 : 10.5) * dpr;
      ctx.font = `600 ${fs}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      const t1 = compact ? `输入层(${zObs3d.length})` : `输入层 z_obs (${zObs3d.length}层)`;
      const t2 = compact ? "非输入 z*" : "当前非输入 z*";
      const w1 = ctx.measureText(t1).width, w2 = ctx.measureText(t2).width;
      const padH = 8 * dpr, boxH = 20 * dpr;
      const boxW = padH + 12 * dpr + w1 + 10 * dpr + 14 * dpr + w2 + padH;
      const lx = 10 * dpr, ly = ch - boxH - 10 * dpr;
      ctx.fillStyle = "rgba(12, 13, 18, 0.74)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx, ly, boxW, boxH, 10 * dpr);
      else ctx.rect(lx, ly, boxW, boxH);
      ctx.fill();
      let cxL = lx + padH;
      const midY = ly + boxH * 0.5;
      ctx.fillStyle = "#FF9F0A";
      ctx.beginPath(); ctx.arc(cxL + 3.5 * dpr, midY, 3.2 * dpr, 0, Math.PI * 2); ctx.fill();
      cxL += 11 * dpr;
      ctx.fillStyle = "#F5F5F7"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(t1, cxL, midY + 0.5 * dpr);
      cxL += w1 + 10 * dpr;
      ctx.strokeStyle = "#2997FF"; ctx.lineWidth = 1.8 * dpr; ctx.setLineDash([3 * dpr, 2 * dpr]);
      ctx.beginPath(); ctx.moveTo(cxL, midY); ctx.lineTo(cxL + 10 * dpr, midY); ctx.stroke();
      ctx.setLineDash([]);
      cxL += 14 * dpr;
      ctx.fillText(t2, cxL, midY + 0.5 * dpr);
    }
    ctx.restore();
  }

  function downloadBlob(content, filename, mime) {
    const blob = new Blob([content], { type: mime }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  async function submitUnifiedResult(payload, mode = "static") {
    const cfg = window.LAPRI_SITE_CONFIG || {};
    const url = (mode === "server") ? `${API_BASE}/api/response` : (cfg.submitUrl || "").trim();
    if (!url) return { ok: false, configured: false, reason: "no_endpoint" };
    const subMode = (mode === "server") ? "json_post" : (cfg.submitMode || "auto");
    const useFormspree = subMode === "formspree" || (subMode === "auto" && url.includes("formspree.io"));
    const useFeishu = subMode === "feishu" || (subMode === "auto" && (url.includes("feishu.cn") || url.includes("larksuite.com")));
    try {
      let body, headers = { "Content-Type": "application/json" };
      if (useFormspree) {
        headers["Accept"] = "application/json";
        body = JSON.stringify({
          _subject: `[3DPath Study] ${payload.edition} - ${payload.reader && payload.reader.id}`,
          edition: payload.edition,
          reader_id: payload.reader && payload.reader.id,
          elapsed_sec: payload.elapsed_sec,
          payload_json: JSON.stringify(payload),
        });
      } else if (useFeishu) {
        body = JSON.stringify({
          msg_type: "text",
          edition: payload.edition,
          reader_id: payload.reader && payload.reader.id,
          elapsed_sec: payload.elapsed_sec,
          payload_json: JSON.stringify(payload),
          content: { text: JSON.stringify(payload) },
        });
      } else {
        body = JSON.stringify(payload);
      }
      const resp = await fetch(url, { method: "POST", headers, body });
      if (!resp.ok) return { ok: false, configured: true, reason: `HTTP ${resp.status}` };
      return { ok: true, configured: true };
    } catch (err) {
      return { ok: false, configured: true, reason: String(err && err.message || err) };
    }
  }

  // ==================== Minimalist Apple Spotlight Guided Tour ====================
  let _tourState = null;
  function _ensureTourDOM() {
    if (document.getElementById("lapriTourCard")) return;
    const st = document.createElement("style");
    st.textContent = `
      .lt-ring{position:fixed;z-index:520;border-radius:14px;pointer-events:none;
        box-shadow:0 0 0 3px #0071E3,0 0 0 8px rgba(0,113,227,0.22),0 0 0 9999px rgba(12,13,18,0.48);
        transition:all .26s cubic-bezier(0.25,0.1,0.25,1);display:none;}
      .lt-ring.open{display:block;}
      .lt-click-trap{position:fixed;inset:0;z-index:519;background:transparent;display:none;}
      .lt-click-trap.open{display:block;}
      .lt-card{position:fixed;z-index:525;width:min(352px,calc(100vw - 28px));
        background:rgba(255,255,255,0.96);backdrop-filter:saturate(180%) blur(20px);-webkit-backdrop-filter:saturate(180%) blur(20px);
        color:#1D1D1F;border-radius:18px;border:1px solid rgba(0,0,0,0.10);
        box-shadow:0 18px 48px rgba(0,0,0,0.24);padding:16px 18px 15px;display:none;
        font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC",sans-serif;}
      .lt-card.open{display:block;animation:ltPop .2s ease-out;}
      @keyframes ltPop{from{opacity:0;transform:translateY(6px) scale(0.98);}to{opacity:1;transform:none;}}
      .lt-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}
      .lt-step-pill{font-size:11px;font-weight:700;color:#0071E3;background:rgba(0,113,227,0.10);padding:2.5px 9px;border-radius:999px;}
      .lt-skip{appearance:none;border:0;background:transparent;color:#86868B;font-size:12px;font-weight:500;cursor:pointer;padding:2px 4px;}
      .lt-skip:hover{color:#1D1D1F;}
      .lt-title{font-size:15px;font-weight:700;letter-spacing:-0.015em;line-height:1.35;margin-bottom:5px;}
      .lt-body{font-size:12.8px;color:#515154;line-height:1.58;}
      .lt-body .en{display:block;font-size:11px;color:#86868B;margin-top:4px;line-height:1.4;}
      .lt-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:13px;padding-top:10px;border-top:1px solid rgba(0,0,0,0.07);}
      .lt-dots{display:flex;gap:5px;align-items:center;}
      .lt-dot{width:6px;height:6px;border-radius:999px;background:#D1D1D6;transition:all .18s;}
      .lt-dot.on{width:16px;background:#0071E3;}
      .lt-btns{display:flex;gap:7px;}
      .lt-btn{appearance:none;border:1px solid rgba(0,0,0,0.12);background:#fff;color:#1D1D1F;
        padding:6px 12px;border-radius:10px;font-size:12.5px;font-weight:600;cursor:pointer;}
      .lt-btn:hover{background:#F5F5F7;}
      .lt-btn.pri{background:#0071E3;border-color:#0071E3;color:#fff;}
      .lt-btn.pri:hover{background:#0077ED;}
    `;
    document.head.appendChild(st);
    const trap = document.createElement("div"); trap.id = "lapriTourTrap"; trap.className = "lt-click-trap";
    const ring = document.createElement("div"); ring.id = "lapriTourRing"; ring.className = "lt-ring";
    const card = document.createElement("div"); card.id = "lapriTourCard"; card.className = "lt-card";
    card.innerHTML = `
      <div class="lt-top"><span class="lt-step-pill" id="ltPill"></span><button type="button" class="lt-skip" id="ltSkip">跳过教程 Skip</button></div>
      <div class="lt-title" id="ltTitle"></div>
      <div class="lt-body" id="ltBody"></div>
      <div class="lt-foot">
        <div class="lt-dots" id="ltDots"></div>
        <div class="lt-btns">
          <button type="button" class="lt-btn" id="ltPrev">上一步</button>
          <button type="button" class="lt-btn pri" id="ltNext">下一步 →</button>
        </div>
      </div>`;
    document.body.append(trap, ring, card);
    document.getElementById("ltSkip").addEventListener("click", () => closeTour(true));
    document.getElementById("ltPrev").addEventListener("click", () => stepTour(-1));
    document.getElementById("ltNext").addEventListener("click", () => stepTour(1));
    trap.addEventListener("click", () => stepTour(1));
    window.addEventListener("resize", () => { if (_tourState) positionTour(); });
    window.addEventListener("scroll", () => { if (_tourState) positionTour(); }, { passive: true });
    document.addEventListener("keydown", e => {
      if (!_tourState) return;
      if (e.key === "Escape") closeTour(true);
      else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); stepTour(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stepTour(-1); }
    });
  }

  function closeTour(markDone = true) {
    if (_tourState && markDone && _tourState.storageKey) {
      try { localStorage.setItem(_tourState.storageKey, "1"); } catch (_) {}
    }
    _tourState = null;
    ["lapriTourRing", "lapriTourCard", "lapriTourTrap"].forEach(id => {
      const el = document.getElementById(id); if (el) el.classList.remove("open");
    });
  }

  function positionTour() {
    if (!_tourState) return;
    const step = _tourState.steps[_tourState.idx];
    const target = typeof step.target === "string" ? document.querySelector(step.target) : step.target;
    const ring = document.getElementById("lapriTourRing");
    const card = document.getElementById("lapriTourCard");
    if (!target || !target.offsetParent) {
      ring.style.left = "50%"; ring.style.top = "50%"; ring.style.width = "0px"; ring.style.height = "0px";
      card.style.left = `${Math.max(14, (window.innerWidth - card.offsetWidth) / 2)}px`;
      card.style.top = `${Math.max(70, (window.innerHeight - card.offsetHeight) / 2)}px`;
      return;
    }
    const r = target.getBoundingClientRect();
    const pad = 6;
    const rx = Math.max(4, r.left - pad), ry = Math.max(4, r.top - pad);
    const rw = Math.min(window.innerWidth - rx - 4, r.width + pad * 2);
    const rh = Math.min(window.innerHeight - ry - 4, r.height + pad * 2);
    ring.style.left = `${rx}px`; ring.style.top = `${ry}px`;
    ring.style.width = `${Math.max(24, rw)}px`; ring.style.height = `${Math.max(24, rh)}px`;

    const cw = card.offsetWidth || 340, ch = card.offsetHeight || 170;
    const vw = window.innerWidth, vh = window.innerHeight;
    let left, top;
    if (vw < 640) {
      // Mobile portrait: cleanly center horizontally and place below or above target (never clip!)
      left = Math.max(12, (vw - cw) * 0.5);
      if (vh - (ry + rh) >= ch + 18) top = ry + rh + 12;
      else if (ry >= ch + 68) top = ry - ch - 12;
      else top = Math.max(60, vh - ch - 14);
    } else if (vw - (rx + rw) >= cw + 24) {
      left = rx + rw + 16;
      top = Math.max(66, Math.min(vh - ch - 14, ry + Math.min(24, rh * 0.2)));
    } else if (vh - (ry + rh) >= ch + 22) {
      left = Math.max(14, Math.min(vw - cw - 14, rx + (rw - cw) * 0.5));
      top = ry + rh + 14;
    } else if (ry >= ch + 74) {
      left = Math.max(14, Math.min(vw - cw - 14, rx + (rw - cw) * 0.5));
      top = ry - ch - 14;
    } else if (rx >= cw + 24) {
      left = rx - cw - 16;
      top = Math.max(66, Math.min(vh - ch - 14, ry));
    } else {
      left = Math.max(14, (vw - cw) / 2);
      top = Math.max(66, vh - ch - 18);
    }
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
  }

  function renderTourStep() {
    if (!_tourState) return;
    const { steps, idx } = _tourState;
    const step = steps[idx];
    const target = typeof step.target === "string" ? document.querySelector(step.target) : step.target;
    if (target && target.scrollIntoView) {
      const r = target.getBoundingClientRect();
      if (r.top < 64 || r.bottom > window.innerHeight - 24) {
        target.scrollIntoView({ behavior: "instant", block: "center" });
      }
    }
    document.getElementById("ltPill").textContent = `新手引导 · ${idx + 1} / ${steps.length}`;
    document.getElementById("ltTitle").textContent = step.title;
    const bodyEl = document.getElementById("ltBody");
    bodyEl.textContent = "";
    bodyEl.appendChild(document.createTextNode(step.body));
    if (step.en) {
      const sp = document.createElement("span"); sp.className = "en"; sp.textContent = step.en;
      bodyEl.appendChild(sp);
    }
    const dots = document.getElementById("ltDots"); dots.innerHTML = "";
    steps.forEach((_, i) => {
      const d = document.createElement("span"); d.className = "lt-dot" + (i === idx ? " on" : "");
      dots.appendChild(d);
    });
    const prevBtn = document.getElementById("ltPrev");
    prevBtn.style.display = idx === 0 ? "none" : "inline-flex";
    document.getElementById("ltNext").textContent = idx === steps.length - 1 ? "开始评估 ✓" : "下一步 →";
    ["lapriTourTrap", "lapriTourRing", "lapriTourCard"].forEach(id => document.getElementById(id).classList.add("open"));
    requestAnimationFrame(() => { positionTour(); setTimeout(positionTour, 260); });
  }

  function stepTour(delta) {
    if (!_tourState) return;
    const nxt = _tourState.idx + delta;
    if (nxt < 0) return;
    if (nxt >= _tourState.steps.length) { closeTour(true); return; }
    _tourState.idx = nxt;
    renderTourStep();
  }

  function startTour(steps, storageKey = null, force = false) {
    if (!steps || !steps.length) return;
    if (!force && storageKey) {
      try { if (localStorage.getItem(storageKey) === "1") return; } catch (_) {}
    }
    _ensureTourDOM();
    _tourState = { steps, idx: 0, storageKey };
    renderTourStep();
  }

  return {
    API_BASE, COHORT_META, QUAL_PALETTE, sanitizeId, getUnobservedZs, getObservedZs,
    hashStr, mulberry32, shuffleSeeded,
    loadStaticManifest, buildStaticSchedule, fetchStaticVolume, ensureFullVolume, onVolumeUpgraded, preloadStaticVolume,
    fetchVolumeFromServer, hasCached, resolveVolume, synthesizeDemoVolume,
    canvasToVolumeXY, canvasToVolumeOrtho, canvasToVolumeXZ,
    drawXY, drawOrtho, drawVolume3D, renderAxialRibbonSVG, downloadBlob, submitUnifiedResult,
    startTour, closeTour
  };
})();
