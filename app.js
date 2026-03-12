// Three.js와 OrbitControls를 ES6 모듈로 import
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ============================================
// 전역 변수
// ============================================
let scene, camera, renderer, controls;
let currentMesh = null;
let autoRotate = false;
let animationId = null;

// 현재 파라미터 상태
const params = {
    shapeType: 'wave',
    height: 10,
    radius: 5,
    // Wave parameters
    amplitude: 1.5,
    frequency: 2,
    phase: 0,
    waveDirection: 'horizontal',
    // Twisted parameters
    twistAmount: 2,
    twistHeight: 20,
    // Tapered/Bulged parameters
    taperAmount: 0.5,
    bulgeIntensity: 0,
    bulgePosition: 0.5,
    // Panelized parameters
    panelU: 8,
    panelV: 10,
    extrusionDepth: 0.2,
    panelGap: 0.1,
    // Perforated parameters
    openingSize: 0.3,
    repetition: 5,
    perforationDepth: 0.3,
    // Display options
    wireframe: false,
    transparent: false
};

// ============================================
// 초기화 함수
// ============================================

/**
 * Three.js 씬 초기화
 */
function initScene() {
    // 씬 생성
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);

    // 카메라 설정
    camera = new THREE.PerspectiveCamera(
        75,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.set(15, 15, 15);
    camera.lookAt(0, 0, 0);

    // 렌더러 설정
    const canvas = document.getElementById('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // OrbitControls 설정
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 5;
    controls.maxDistance = 100;

    // 조명 설정
    setupLights();

    // 바닥 그리드 추가
    addGrid();

    // 초기 형태 생성
    updateMesh();

    // 리사이즈 핸들러
    window.addEventListener('resize', onWindowResize);

    // 애니메이션 루프 시작
    animate();
}

/**
 * 조명 설정
 */
function setupLights() {
    // 주 조명 (햇빛 느낌)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    directionalLight.shadow.camera.left = -20;
    directionalLight.shadow.camera.right = 20;
    directionalLight.shadow.camera.top = 20;
    directionalLight.shadow.camera.bottom = -20;
    scene.add(directionalLight);

    // 보조 조명 (환경광)
    const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
    scene.add(ambientLight);

    // 후면 조명 (깊이감 추가)
    const backLight = new THREE.DirectionalLight(0x4a9eff, 0.3);
    backLight.position.set(-10, 5, -10);
    scene.add(backLight);
}

/**
 * 바닥 그리드 추가
 */
function addGrid() {
    const gridHelper = new THREE.GridHelper(50, 50, 0x3a3a3a, 0x2a2a2a);
    scene.add(gridHelper);

    // 바닥 평면 (그림자용)
    const planeGeometry = new THREE.PlaneGeometry(50, 50);
    const planeMaterial = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        roughness: 0.8,
        metalness: 0.2
    });
    const plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.01;
    plane.receiveShadow = true;
    scene.add(plane);
}

// ============================================
// 형태 생성 함수들
// ============================================

/**
 * Wave Facade 생성
 * Sine 함수를 사용하여 표면이 주기적으로 변형되는 외피
 */
function createWaveFacade() {
    const segments = 64;
    const geometry = new THREE.CylinderGeometry(
        params.radius,
        params.radius,
        params.height,
        segments,
        Math.floor(params.height * 2)
    );

    const positions = geometry.attributes.position;
    const count = positions.count;

    for (let i = 0; i < count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        // 원통의 반지름 계산
        const radius = Math.sqrt(x * x + z * z);
        const angle = Math.atan2(z, x);

        // Wave 변형 적용
        let offset = 0;
        if (params.waveDirection === 'horizontal') {
            // 수평 방향 파도 (각도 기반)
            offset = params.amplitude * Math.sin(
                angle * params.frequency + params.phase
            );
        } else {
            // 수직 방향 파도 (높이 기반)
            const normalizedY = (y + params.height / 2) / params.height;
            offset = params.amplitude * Math.sin(
                normalizedY * params.frequency * Math.PI * 2 + params.phase
            );
        }

        // 새로운 위치 계산
        const newRadius = radius + offset;
        positions.setX(i, Math.cos(angle) * newRadius);
        positions.setZ(i, Math.sin(angle) * newRadius);
    }

    geometry.computeVertexNormals();
    return geometry;
}

/**
 * Twisted Tower Skin 생성
 * 위로 갈수록 회전하는 외피
 */
function createTwistedTower() {
    const segments = 64;
    const geometry = new THREE.CylinderGeometry(
        params.radius,
        params.radius,
        params.height,
        segments,
        Math.floor(params.height * 2)
    );

    const positions = geometry.attributes.position;
    const count = positions.count;

    for (let i = 0; i < count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        // 원통의 반지름과 각도 계산
        const radius = Math.sqrt(x * x + z * z);
        const angle = Math.atan2(z, x);

        // 높이에 따른 회전 각도 계산
        // normalizedY: 0 (바닥) ~ 1 (꼭대기)
        const normalizedY = (y + params.height / 2) / params.height;
        const twistAngle = angle + normalizedY * params.twistAmount * Math.PI * 2;

        // 회전된 위치 계산
        positions.setX(i, Math.cos(twistAngle) * radius);
        positions.setZ(i, Math.sin(twistAngle) * radius);
    }

    geometry.computeVertexNormals();
    return geometry;
}

/**
 * Tapered / Bulged Form 생성
 * 위로 갈수록 가늘어지거나 중간이 부풀어오르는 형태
 */
function createTaperedBulged() {
    const segments = 64;
    const geometry = new THREE.CylinderGeometry(
        params.radius,
        params.radius,
        params.height,
        segments,
        Math.floor(params.height * 2)
    );

    const positions = geometry.attributes.position;
    const count = positions.count;

    for (let i = 0; i < count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        // 원통의 반지름과 각도 계산
        const radius = Math.sqrt(x * x + z * z);
        const angle = Math.atan2(z, x);

        // normalizedY: 0 (바닥) ~ 1 (꼭대기)
        const normalizedY = (y + params.height / 2) / params.height;

        // Taper 효과: 위로 갈수록 가늘어짐
        let taperFactor = 1 - normalizedY * params.taperAmount;

        // Bulge 효과: 중간 부분이 부풀어오름
        // Gaussian-like curve를 사용하여 부풀어오름 효과 생성
        const bulgeDistance = Math.abs(normalizedY - params.bulgePosition);
        const bulgeFactor = Math.exp(-bulgeDistance * bulgeDistance * 10) * params.bulgeIntensity;
        taperFactor += bulgeFactor;

        // 최종 반지름 계산
        const newRadius = radius * taperFactor;

        // 새로운 위치 계산
        positions.setX(i, Math.cos(angle) * newRadius);
        positions.setZ(i, Math.sin(angle) * newRadius);
    }

    geometry.computeVertexNormals();
    return geometry;
}

/**
 * Panelized Facade 생성
 * 표면이 패널처럼 분할되어 보이는 형태
 */
function createPanelizedFacade() {
    const geometry = new THREE.CylinderGeometry(
        params.radius,
        params.radius,
        params.height,
        params.panelU,
        params.panelV
    );

    const positions = geometry.attributes.position;
    const count = positions.count;

    // 각 패널의 중심점을 계산하고 변형
    for (let i = 0; i < count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        const radius = Math.sqrt(x * x + z * z);
        const angle = Math.atan2(z, x);

        // 패널 인덱스 계산
        const normalizedY = (y + params.height / 2) / params.height;
        const panelUIndex = Math.floor((angle + Math.PI) / (2 * Math.PI) * params.panelU);
        const panelVIndex = Math.floor(normalizedY * params.panelV);

        // 패널 중심으로부터의 거리 계산
        const panelCenterAngle = (panelUIndex + 0.5) / params.panelU * 2 * Math.PI - Math.PI;
        const panelCenterY = (panelVIndex + 0.5) / params.panelV * params.height - params.height / 2;

        // 패널 중심으로부터의 오프셋
        const angleOffset = angle - panelCenterAngle;
        const yOffset = y - panelCenterY;

        // 패널 경계에서 gap 적용
        const angleStep = (2 * Math.PI) / params.panelU;
        const yStep = params.height / params.panelV;

        // 패널 내부인지 확인 (gap 제외)
        const isInsidePanel = 
            Math.abs(angleOffset) < angleStep / 2 - params.panelGap &&
            Math.abs(yOffset) < yStep / 2 - params.panelGap;

        if (isInsidePanel) {
            // 패널을 밖으로 돌출
            const extrusion = params.extrusionDepth;
            const newRadius = radius + extrusion;
            positions.setX(i, Math.cos(angle) * newRadius);
            positions.setZ(i, Math.sin(angle) * newRadius);
        } else {
            // 패널 사이의 gap은 안쪽으로
            const newRadius = radius - params.panelGap;
            if (newRadius > 0) {
                positions.setX(i, Math.cos(angle) * newRadius);
                positions.setZ(i, Math.sin(angle) * newRadius);
            }
        }
    }

    geometry.computeVertexNormals();
    return geometry;
}

/**
 * Perforated Skin 생성
 * 외피에 개구부가 반복적으로 생기는 느낌
 */
function createPerforatedSkin() {
    const segments = 64;
    const geometry = new THREE.CylinderGeometry(
        params.radius,
        params.radius,
        params.height,
        segments,
        Math.floor(params.height * 2)
    );

    const positions = geometry.attributes.position;
    const count = positions.count;

    for (let i = 0; i < count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);

        const radius = Math.sqrt(x * x + z * z);
        const angle = Math.atan2(z, x);

        // 개구부 패턴 생성 (사인파 기반)
        const normalizedY = (y + params.height / 2) / params.height;
        const u = (angle + Math.PI) / (2 * Math.PI);
        const v = normalizedY;

        // 반복 패턴 계산
        const patternU = Math.sin(u * params.repetition * Math.PI * 2);
        const patternV = Math.sin(v * params.repetition * Math.PI * 2);
        const pattern = (patternU * patternV + 2) / 4; // 0 ~ 1 범위로 정규화

        // 개구부 영역 판단
        if (pattern < params.openingSize) {
            // 개구부: 안쪽으로 들어감
            const newRadius = radius * (1 - params.perforationDepth);
            positions.setX(i, Math.cos(angle) * newRadius);
            positions.setZ(i, Math.sin(angle) * newRadius);
        } else {
            // 일반 표면: 약간 돌출
            const newRadius = radius * (1 + params.perforationDepth * 0.1);
            positions.setX(i, Math.cos(angle) * newRadius);
            positions.setZ(i, Math.sin(angle) * newRadius);
        }
    }

    geometry.computeVertexNormals();
    return geometry;
}

// ============================================
// 메시 업데이트 함수
// ============================================

/**
 * 현재 파라미터에 따라 메시 생성 및 업데이트
 */
function updateMesh() {
    // 기존 메시 제거
    if (currentMesh) {
        scene.remove(currentMesh);
        if (currentMesh.geometry) currentMesh.geometry.dispose();
        if (currentMesh.material) currentMesh.material.dispose();
    }

    // 새로운 geometry 생성
    let geometry;
    switch (params.shapeType) {
        case 'wave':
            geometry = createWaveFacade();
            break;
        case 'twisted':
            geometry = createTwistedTower();
            break;
        case 'tapered':
            geometry = createTaperedBulged();
            break;
        case 'panelized':
            geometry = createPanelizedFacade();
            break;
        case 'perforated':
            geometry = createPerforatedSkin();
            break;
        default:
            geometry = createWaveFacade();
    }

    // 재질 생성
    const material = new THREE.MeshStandardMaterial({
        color: 0x6ab7ff,
        metalness: 0.3,
        roughness: 0.4,
        wireframe: params.wireframe,
        transparent: params.transparent,
        opacity: params.transparent ? 0.7 : 1.0,
        depthWrite: !params.transparent  // 투명도가 있을 때는 depthWrite를 false로 설정
    });

    // 메시 생성 및 추가
    currentMesh = new THREE.Mesh(geometry, material);
    currentMesh.castShadow = true;
    currentMesh.receiveShadow = true;
    
    // 건축물의 바닥이 평면(y=0)에 닿도록 위치 조정
    // CylinderGeometry는 중심이 원점에 있으므로, 높이의 절반만큼 위로 이동
    currentMesh.position.y = params.height / 2;
    
    scene.add(currentMesh);
}

// ============================================
// UI 이벤트 핸들러
// ============================================

/**
 * UI 초기화 및 이벤트 리스너 설정
 */
function initUI() {
    // 형태 선택
    const shapeTypeSelect = document.getElementById('shape-type');
    shapeTypeSelect.addEventListener('change', (e) => {
        params.shapeType = e.target.value;
        updateParameterVisibility();
        updateMesh();
        updateDescription();
    });

    // 공통 파라미터
    setupSlider('height', 'height-value', (v) => {
        params.height = parseFloat(v);
        updateMesh();
    });

    setupSlider('radius', 'radius-value', (v) => {
        params.radius = parseFloat(v);
        updateMesh();
    });

    // Wave 파라미터
    setupSlider('amplitude', 'amplitude-value', (v) => {
        params.amplitude = parseFloat(v);
        updateMesh();
    });

    setupSlider('frequency', 'frequency-value', (v) => {
        params.frequency = parseFloat(v);
        updateMesh();
    });

    setupSlider('phase', 'phase-value', (v) => {
        params.phase = parseFloat(v);
        updateMesh();
    });

    const waveDirection = document.getElementById('wave-direction');
    waveDirection.addEventListener('change', (e) => {
        params.waveDirection = e.target.value;
        updateMesh();
    });

    // Twisted 파라미터
    setupSlider('twist-amount', 'twist-amount-value', (v) => {
        params.twistAmount = parseFloat(v);
        updateMesh();
    });

    setupSlider('twist-height', 'twist-height-value', (v) => {
        params.twistHeight = parseFloat(v);
        updateMesh();
    });

    // Tapered/Bulged 파라미터
    setupSlider('taper-amount', 'taper-amount-value', (v) => {
        params.taperAmount = parseFloat(v);
        updateMesh();
    });

    setupSlider('bulge-intensity', 'bulge-intensity-value', (v) => {
        params.bulgeIntensity = parseFloat(v);
        updateMesh();
    });

    setupSlider('bulge-position', 'bulge-position-value', (v) => {
        params.bulgePosition = parseFloat(v);
        updateMesh();
    });

    // Panelized 파라미터
    setupSlider('panel-u', 'panel-u-value', (v) => {
        params.panelU = parseInt(v);
        updateMesh();
    });

    setupSlider('panel-v', 'panel-v-value', (v) => {
        params.panelV = parseInt(v);
        updateMesh();
    });

    setupSlider('extrusion-depth', 'extrusion-depth-value', (v) => {
        params.extrusionDepth = parseFloat(v);
        updateMesh();
    });

    setupSlider('panel-gap', 'panel-gap-value', (v) => {
        params.panelGap = parseFloat(v);
        updateMesh();
    });

    // Perforated 파라미터
    setupSlider('opening-size', 'opening-size-value', (v) => {
        params.openingSize = parseFloat(v);
        updateMesh();
    });

    setupSlider('repetition', 'repetition-value', (v) => {
        params.repetition = parseInt(v);
        updateMesh();
    });

    setupSlider('perforation-depth', 'perforation-depth-value', (v) => {
        params.perforationDepth = parseFloat(v);
        updateMesh();
    });

    // Display 옵션
    document.getElementById('wireframe').addEventListener('change', (e) => {
        params.wireframe = e.target.checked;
        if (currentMesh) {
            currentMesh.material.wireframe = params.wireframe;
        }
    });

    document.getElementById('transparent').addEventListener('change', (e) => {
        params.transparent = e.target.checked;
        if (currentMesh) {
            currentMesh.material.transparent = params.transparent;
            currentMesh.material.opacity = params.transparent ? 0.7 : 1.0;
            currentMesh.material.depthWrite = !params.transparent;  // 투명도에 따라 depthWrite 조절
            currentMesh.material.needsUpdate = true;  // 재질 업데이트 강제
        }
    });

    document.getElementById('auto-rotate').addEventListener('change', (e) => {
        autoRotate = e.target.checked;
    });

    // Preset 버튼
    document.getElementById('preset-gaudi').addEventListener('click', () => {
        applyPreset('gaudi');
    });

    document.getElementById('preset-zaha').addEventListener('click', () => {
        applyPreset('zaha');
    });

    document.getElementById('preset-simple').addEventListener('click', () => {
        applyPreset('simple');
    });

    document.getElementById('preset-louver').addEventListener('click', () => {
        applyPreset('louver');
    });

    // Reset 버튼
    document.getElementById('reset-btn').addEventListener('click', () => {
        resetToDefault();
    });

    // 초기 상태 설정
    updateParameterVisibility();
    updateDescription();
}

/**
 * 슬라이더 설정 헬퍼 함수
 */
function setupSlider(sliderId, valueId, callback) {
    const slider = document.getElementById(sliderId);
    const valueDisplay = document.getElementById(valueId);

    slider.addEventListener('input', (e) => {
        const value = e.target.value;
        valueDisplay.textContent = value;
        callback(value);
    });
}

/**
 * 현재 선택된 형태에 따라 파라미터 섹션 표시/숨김
 */
function updateParameterVisibility() {
    // 모든 파라미터 섹션 숨김
    document.getElementById('wave-params').style.display = 'none';
    document.getElementById('twisted-params').style.display = 'none';
    document.getElementById('tapered-params').style.display = 'none';
    document.getElementById('panelized-params').style.display = 'none';
    document.getElementById('perforated-params').style.display = 'none';

    // 현재 형태에 해당하는 섹션만 표시
    switch (params.shapeType) {
        case 'wave':
            document.getElementById('wave-params').style.display = 'block';
            break;
        case 'twisted':
            document.getElementById('twisted-params').style.display = 'block';
            break;
        case 'tapered':
            document.getElementById('tapered-params').style.display = 'block';
            break;
        case 'panelized':
            document.getElementById('panelized-params').style.display = 'block';
            break;
        case 'perforated':
            document.getElementById('perforated-params').style.display = 'block';
            break;
    }
}

/**
 * 현재 형태에 대한 설명 업데이트
 */
function updateDescription() {
    const typeElement = document.getElementById('current-type');
    const descElement = document.getElementById('current-description');

    const descriptions = {
        wave: {
            name: 'Wave Facade',
            desc: 'Sine function 기반으로 표면이 주기적으로 변형됨. 수평 또는 수직 방향의 파도 효과를 생성합니다.'
        },
        twisted: {
            name: 'Twisted Tower Skin',
            desc: '위로 갈수록 회전하는 외피. 높이에 따라 각도가 변하는 나선형 구조를 만듭니다.'
        },
        tapered: {
            name: 'Tapered / Bulged Form',
            desc: '위로 갈수록 가늘어지거나 중간이 부풀어오르는 형태. Taper와 Bulge 효과를 조합할 수 있습니다.'
        },
        panelized: {
            name: 'Panelized Facade',
            desc: '표면이 패널처럼 분할되어 보이는 형태. 각 패널의 돌출 깊이와 간격을 조절할 수 있습니다.'
        },
        perforated: {
            name: 'Perforated Skin',
            desc: '외피에 개구부가 반복적으로 생기는 느낌. 사인파 패턴을 사용하여 규칙적인 개구부를 생성합니다.'
        }
    };

    const info = descriptions[params.shapeType];
    typeElement.textContent = info.name;
    descElement.textContent = info.desc;
}

/**
 * Preset 적용
 */
function applyPreset(presetName) {
    // 기본값으로 리셋
    resetToDefault();

    switch (presetName) {
        case 'gaudi':
            // Gaudi-like: 유기적인 곡선과 부풀어오름
            params.shapeType = 'tapered';
            params.height = 25;
            params.radius = 6;
            params.taperAmount = 0.3;
            params.bulgeIntensity = 2.5;
            params.bulgePosition = 0.4;
            break;

        case 'zaha':
            // Zaha-like: 유동적인 파도와 회전
            params.shapeType = 'twisted';
            params.height = 30;
            params.radius = 5;
            params.twistAmount = 3.5;
            break;

        case 'simple':
            // Simple Tower: 단순한 원통형
            params.shapeType = 'tapered';
            params.height = 10;
            params.radius = 5;
            params.taperAmount = 0.1;
            params.bulgeIntensity = 0;
            break;

        case 'louver':
            // Louver Skin: 수평 패널 느낌
            params.shapeType = 'panelized';
            params.height = 25;
            params.radius = 5;
            params.panelU = 16;
            params.panelV = 20;
            params.extrusionDepth = 0.15;
            params.panelGap = 0.05;
            break;
    }

    // UI 업데이트
    updateUIFromParams();
    updateParameterVisibility();
    updateDescription();
    updateMesh();
}

/**
 * UI를 파라미터 값에 맞게 업데이트
 */
function updateUIFromParams() {
    document.getElementById('shape-type').value = params.shapeType;
    document.getElementById('height').value = params.height;
    document.getElementById('height-value').textContent = params.height;
    document.getElementById('radius').value = params.radius;
    document.getElementById('radius-value').textContent = params.radius;

    // Wave
    document.getElementById('amplitude').value = params.amplitude;
    document.getElementById('amplitude-value').textContent = params.amplitude;
    document.getElementById('frequency').value = params.frequency;
    document.getElementById('frequency-value').textContent = params.frequency;
    document.getElementById('phase').value = params.phase;
    document.getElementById('phase-value').textContent = params.phase;
    document.getElementById('wave-direction').value = params.waveDirection;

    // Twisted
    document.getElementById('twist-amount').value = params.twistAmount;
    document.getElementById('twist-amount-value').textContent = params.twistAmount;
    document.getElementById('twist-height').value = params.twistHeight;
    document.getElementById('twist-height-value').textContent = params.twistHeight;

    // Tapered
    document.getElementById('taper-amount').value = params.taperAmount;
    document.getElementById('taper-amount-value').textContent = params.taperAmount;
    document.getElementById('bulge-intensity').value = params.bulgeIntensity;
    document.getElementById('bulge-intensity-value').textContent = params.bulgeIntensity;
    document.getElementById('bulge-position').value = params.bulgePosition;
    document.getElementById('bulge-position-value').textContent = params.bulgePosition;

    // Panelized
    document.getElementById('panel-u').value = params.panelU;
    document.getElementById('panel-u-value').textContent = params.panelU;
    document.getElementById('panel-v').value = params.panelV;
    document.getElementById('panel-v-value').textContent = params.panelV;
    document.getElementById('extrusion-depth').value = params.extrusionDepth;
    document.getElementById('extrusion-depth-value').textContent = params.extrusionDepth;
    document.getElementById('panel-gap').value = params.panelGap;
    document.getElementById('panel-gap-value').textContent = params.panelGap;

    // Perforated
    document.getElementById('opening-size').value = params.openingSize;
    document.getElementById('opening-size-value').textContent = params.openingSize;
    document.getElementById('repetition').value = params.repetition;
    document.getElementById('repetition-value').textContent = params.repetition;
    document.getElementById('perforation-depth').value = params.perforationDepth;
    document.getElementById('perforation-depth-value').textContent = params.perforationDepth;
}

/**
 * 기본값으로 리셋
 */
function resetToDefault() {
    params.shapeType = 'wave';
    params.height = 10;
    params.radius = 5;
    params.amplitude = 1.5;
    params.frequency = 2;
    params.phase = 0;
    params.waveDirection = 'horizontal';
    params.twistAmount = 2;
    params.twistHeight = 20;
    params.taperAmount = 0.5;
    params.bulgeIntensity = 0;
    params.bulgePosition = 0.5;
    params.panelU = 8;
    params.panelV = 10;
    params.extrusionDepth = 0.2;
    params.panelGap = 0.1;
    params.openingSize = 0.3;
    params.repetition = 5;
    params.perforationDepth = 0.3;
    params.wireframe = false;
    params.transparent = false;
    autoRotate = false;

    document.getElementById('wireframe').checked = false;
    document.getElementById('transparent').checked = false;
    document.getElementById('auto-rotate').checked = false;

    updateUIFromParams();
    updateParameterVisibility();
    updateDescription();
    updateMesh();
}

// ============================================
// 애니메이션 및 렌더링
// ============================================

/**
 * 윈도우 리사이즈 핸들러
 */
function onWindowResize() {
    const canvas = document.getElementById('canvas');
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
}

/**
 * 애니메이션 루프
 */
function animate() {
    animationId = requestAnimationFrame(animate);

    // Auto rotate
    if (autoRotate && currentMesh) {
        currentMesh.rotation.y += 0.005;
    }

    // Controls 업데이트
    controls.update();

    // 렌더링
    renderer.render(scene, camera);
}

// ============================================
// 초기화 실행
// ============================================

// DOM이 로드된 후 초기화
document.addEventListener('DOMContentLoaded', () => {
    initUI();
    initScene();
});
