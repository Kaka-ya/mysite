import React, { useRef, useState, useEffect, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, RoundedBox, ContactShadows, useGLTF, Center } from '@react-three/drei';
import * as THREE from 'three';

/**
 * 錯誤邊界元件 (防止任何 3D 渲染異常導致整個 React 頁面崩潰消失)
 */
class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.warn('3D Canvas encountered an issue, rendering fallback:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

/**
 * 備援視覺元件 (Minimal Tech 向量圖示，於 WebGL 異常或錯誤時呈現)
 */
function WorkstationFallback() {
  return (
    <div
      className="pc-fallback-container"
      role="img"
      aria-label="電腦主機視覺預覽"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F5F8FC',
      }}
    >
      <svg
        viewBox="0 0 520 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: '80%', maxWidth: '440px', opacity: 0.9 }}
      >
        <rect x="40" y="40" width="280" height="180" rx="10" stroke="#DBEAFE" strokeWidth="2" fill="#FFFFFF" />
        <rect x="52" y="52" width="256" height="156" rx="6" fill="#F8FAFC" />
        <path d="M165 220 L160 270 L130 275 L230 275 L200 270 L195 220 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="350" y="60" width="130" height="230" rx="10" stroke="#BFDBFE" strokeWidth="2" fill="#FFFFFF" />
        <line x1="365" y1="80" x2="465" y2="80" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />
        <circle cx="450" cy="72" r="5" fill="#2563EB" />
        <rect x="365" y="100" width="100" height="170" rx="6" stroke="#93C5FD" strokeWidth="1.5" fill="#EFF6FF" />
        <circle cx="415" cy="140" r="22" stroke="#2563EB" strokeWidth="2" fill="#DBEAFE" />
        <rect x="380" y="195" width="70" height="24" rx="4" stroke="#2563EB" strokeWidth="1.5" fill="#FFFFFF" />
        <line x1="70" y1="180" x2="160" y2="180" stroke="#2563EB" strokeWidth="2" />
        <line x1="70" y1="190" x2="120" y2="190" stroke="#60A5FA" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

/**
 * 旋轉風扇葉片組件 (具備真實轉動動畫與黑色空氣力學葉片)
 */
function FanBlades({ radius = 0.23, bladeCount = 9, color = '#1E232B' }) {
  const fanGroupRef = useRef();

  useFrame((_, delta) => {
    if (fanGroupRef.current) {
      fanGroupRef.current.rotation.z += delta * 10; // 平穩旋轉動畫
    }
  });

  return (
    <group>
      {/* 圓形外框與導風環 */}
      <mesh position={[0, 0, 0]}>
        <ringGeometry args={[radius * 0.94, radius, 32]} />
        <meshStandardMaterial color="#16181D" metalness={0.7} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>

      {/* 旋轉葉片與中心轉子 */}
      <group ref={fanGroupRef}>
        {/* 中心馬達圓柱軸承 */}
        <mesh position={[0, 0, 0.005]}>
          <cylinderGeometry args={[radius * 0.32, radius * 0.32, 0.02, 24]} rotation={[Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#111317" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* 中心同心圓質感裝飾 */}
        <mesh position={[0, 0, 0.016]}>
          <circleGeometry args={[radius * 0.22, 24]} />
          <meshStandardMaterial color="#2B303A" metalness={0.9} roughness={0.2} />
        </mesh>

        {/* 空氣力學弧形扇葉 */}
        {Array.from({ length: bladeCount }).map((_, i) => {
          const angle = (i * Math.PI * 2) / bladeCount;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * radius * 0.52, Math.sin(angle) * radius * 0.52, 0.008]}
              rotation={[0, 0, angle + 0.38]}
            >
              <boxGeometry args={[radius * 0.62, radius * 0.22, 0.008]} />
              <meshStandardMaterial color={color} roughness={0.35} metalness={0.4} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/**
 * 內建高精度 3D 桌上型電腦主機模型 (Procedural Stealth Black Gaming PC Tower)
 * 完美還原參考圖中的消光黑機殼、金屬沖孔前網、鋁合金單塔散熱器、水平旗艦顯卡、雙通道記憶體、後置 I/O 遮罩與微霓虹線條
 */
function BuiltInPCTower() {
  return (
    <group position={[0, 0.08, 0]}>
      {/* =================================================================== */}
      {/* 1. 機殼金屬幾何主骨架 (Chassis Structure & Exterior Panels) */}
      {/* 消光黑霧面烤漆鋼板材質 (#181A20 / #1F2229) */}
      {/* =================================================================== */}

      {/* 1.1 頂部面板 (Top Metal Plate) - 具備下凹式磁吸防塵網與前側 I/O */}
      <group position={[0, 1.13, 0]}>
        <mesh>
          <RoundedBox args={[1.05, 0.06, 2.15]} radius={0.02} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.45} roughness={0.35} />
          </RoundedBox>
        </mesh>
        {/* 頂部下凹散熱沖孔防塵濾網 (Top Magnetic Honeycomb Dust Filter) */}
        <mesh position={[0, 0.032, -0.06]}>
          <planeGeometry args={[0.74, 1.62]} />
          <meshStandardMaterial color="#121418" metalness={0.6} roughness={0.7} />
        </mesh>
        {/* 頂部防塵網邊框磁吸邊條 */}
        <mesh position={[0, 0.033, -0.06]}>
          <ringGeometry args={[0.36, 0.38, 4]} />
        </mesh>
        {/* 前側 I/O 控制區 (電源鍵、重開機鍵、音訊孔、USB 3.0) */}
        <group position={[0.32, 0.032, 0.92]}>
          {/* 主電源圓形開關 */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.008, 24]} />
            <meshStandardMaterial color="#2E3440" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* 電源鍵外圍極細科技藍光圈 */}
          <mesh position={[0, 0.005, 0]}>
            <ringGeometry args={[0.026, 0.032, 24]} />
            <meshStandardMaterial color="#00E5FF" emissive="#00E5FF" emissiveIntensity={2.5} side={THREE.DoubleSide} />
          </mesh>
          {/* 3.5mm 耳機麥克風音訊孔 */}
          <mesh position={[-0.08, 0, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.006, 16]} />
            <meshStandardMaterial color="#0B0D11" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* USB 3.0 Type-A 藍色介面 1 */}
          <mesh position={[-0.15, 0, 0]}>
            <boxGeometry args={[0.03, 0.006, 0.045]} />
            <meshStandardMaterial color="#2563EB" metalness={0.5} roughness={0.3} />
          </mesh>
          {/* USB 3.0 Type-A 藍色介面 2 */}
          <mesh position={[-0.22, 0, 0]}>
            <boxGeometry args={[0.03, 0.006, 0.045]} />
            <meshStandardMaterial color="#2563EB" metalness={0.5} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* 1.2 底部金屬底板 (Bottom Plate) */}
      <group position={[0, -1.13, 0]}>
        <mesh>
          <RoundedBox args={[1.05, 0.06, 2.15]} radius={0.02} smoothness={4}>
            <meshStandardMaterial color="#181A20" metalness={0.4} roughness={0.4} />
          </RoundedBox>
        </mesh>
      </group>

      {/* 1.3 右側封閉式消光黑金屬側板 (Right Steel Side Panel) */}
      <group position={[0.51, 0, 0]}>
        <mesh>
          <RoundedBox args={[0.04, 2.2, 2.12]} radius={0.018} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.38} />
          </RoundedBox>
        </mesh>
        {/* 內側主機板安裝托盤鋼板 (Motherboard Tray Backing) */}
        <mesh position={[-0.025, 0.12, -0.05]}>
          <planeGeometry args={[1.86, 1.86]} />
          <meshStandardMaterial color="#111317" metalness={0.6} roughness={0.45} />
        </mesh>
      </group>

      {/* 1.4 前方邊框結構 (Front Outer Perimeter Frame) */}
      <group position={[0, 0, 1.055]}>
        {/* 前頂橫樑 */}
        <mesh position={[0, 1.07, 0]}>
          <RoundedBox args={[1.01, 0.06, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
        {/* 前底橫樑 */}
        <mesh position={[0, -1.07, 0]}>
          <RoundedBox args={[1.01, 0.06, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
        {/* 前右立柱 */}
        <mesh position={[0.49, 0, 0]}>
          <RoundedBox args={[0.04, 2.14, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
        {/* 前左立柱 */}
        <mesh position={[-0.49, 0, 0]}>
          <RoundedBox args={[0.04, 2.14, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
      </group>

      {/* 1.5 後方主板 I/O 與 PCIe 擴充槽面板 (Rear Chassis Panel with Ports & PCIe Slots) */}
      <group position={[0, 0, -1.055]}>
        {/* 後板外圍框架 */}
        <mesh position={[0, 1.07, 0]}>
          <RoundedBox args={[1.01, 0.06, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
        <mesh position={[0, -1.07, 0]}>
          <RoundedBox args={[1.01, 0.06, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
        <mesh position={[0.49, 0, 0]}>
          <RoundedBox args={[0.04, 2.14, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
        <mesh position={[-0.49, 0, 0]}>
          <RoundedBox args={[0.04, 2.14, 0.04]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>

        {/* 後置主機板 I/O 擋板 (Motherboard Rear I/O Shield - 銀灰金屬板與真實連接埠) */}
        <group position={[0.34, 0.56, -0.01]}>
          <mesh>
            <planeGeometry args={[0.18, 0.62]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* 頂部 USB 2.0 雙埠 (黑色) */}
          <mesh position={[0, 0.22, -0.003]}>
            <boxGeometry args={[0.08, 0.06, 0.01]} />
            <meshStandardMaterial color="#111317" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* 中間 USB 3.0 四埠 (經典科技藍) */}
          <mesh position={[0, 0.08, -0.003]}>
            <boxGeometry args={[0.08, 0.12, 0.01]} />
            <meshStandardMaterial color="#2563EB" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* RJ-45 乙太有線網路孔 (LAN Port) 與 USB 3.2 (紅色) */}
          <mesh position={[0, -0.05, -0.003]}>
            <boxGeometry args={[0.08, 0.07, 0.01]} />
            <meshStandardMaterial color="#DC2626" metalness={0.6} roughness={0.3} />
          </mesh>
          {/* 底部 3 個 3.5mm 專業彩色音源插孔 (藍/綠/粉紅 - 完美還原參考圖 2) */}
          {[-0.04, 0, 0.04].map((xOff, idx) => {
            const jackColors = ['#38BDF8', '#22C55E', '#EC4899'];
            return (
              <mesh key={`audio-jack-${idx}`} position={[xOff, -0.22, -0.004]}>
                <cylinderGeometry args={[0.012, 0.012, 0.012, 16]} rotation={[Math.PI / 2, 0, 0]} />
                <meshStandardMaterial color={jackColors[idx]} metalness={0.7} roughness={0.3} />
              </mesh>
            );
          })}
        </group>

        {/* 後置 120mm 排氣風扇圓形散熱蜂巢沖孔網 (Rear Fan Honeycomb Mesh) */}
        <mesh position={[-0.08, 0.58, -0.01]}>
          <circleGeometry args={[0.26, 32]} />
          <meshStandardMaterial color="#111317" metalness={0.8} roughness={0.4} />
        </mesh>

        {/* 7 組水平金屬通風 PCIe 擴充檔板 (PCIe Expansion Slots with Ventilation Slots) */}
        <group position={[0.06, -0.16, -0.01]}>
          {Array.from({ length: 7 }).map((_, i) => (
            <mesh key={`pcie-slot-${i}`} position={[0, -i * 0.075, 0]}>
              <RoundedBox args={[0.48, 0.058, 0.01]} radius={0.005} smoothness={2}>
                <meshStandardMaterial
                  color={i === 2 || i === 3 ? '#64748B' : '#94A3B8'}
                  metalness={0.85}
                  roughness={0.25}
                />
              </RoundedBox>
            </mesh>
          ))}
          {/* 顯卡專屬 DisplayPort / HDMI 視訊輸出埠 (於第 3 檔板) */}
          <group position={[-0.04, -0.15, -0.008]}>
            {[-0.1, 0, 0.1].map((xp, pIdx) => (
              <mesh key={`gpu-out-${pIdx}`} position={[xp, 0, 0]}>
                <boxGeometry args={[0.04, 0.018, 0.012]} />
                <meshStandardMaterial color="#0F172A" metalness={0.9} roughness={0.2} />
              </mesh>
            ))}
          </group>
        </group>

        {/* 底部電源供應器安裝開孔與品字電源插座、I/O 船型開關 (PSU Rear AC Inlet & Rocker Switch) */}
        <group position={[0, -0.84, -0.01]}>
          {/* 電源供應器後板沖孔網 */}
          <mesh>
            <RoundedBox args={[0.76, 0.38, 0.01]} radius={0.01} smoothness={2}>
              <meshStandardMaterial color="#181A20" metalness={0.8} roughness={0.3} />
            </RoundedBox>
          </mesh>
          {/* 三孔品字 AC 電源插座 */}
          <mesh position={[-0.18, 0, -0.008]}>
            <boxGeometry args={[0.14, 0.1, 0.012]} />
            <meshStandardMaterial color="#0B0D11" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* 電源 I/O 翹板開關 (Rocker Switch) */}
          <mesh position={[0.18, 0, -0.008]}>
            <boxGeometry args={[0.09, 0.11, 0.014]} />
            <meshStandardMaterial color="#222730" metalness={0.8} roughness={0.25} />
          </mesh>
          {/* 開關上的 "|" "O" 印刷標示 */}
          <mesh position={[0.18, 0.022, -0.016]}>
            <planeGeometry args={[0.02, 0.02]} />
            <meshStandardMaterial color="#F8FAFC" />
          </mesh>
        </group>
      </group>

      {/* 1.6 左側側窗邊框導軌 (Left Window Perimeter Frame) */}
      <group position={[-0.505, 0, 0]}>
        <mesh position={[0, 1.07, 0]}>
          <RoundedBox args={[0.04, 0.06, 2.07]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
        <mesh position={[0, -1.07, 0]}>
          <RoundedBox args={[0.04, 0.06, 2.07]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.4} roughness={0.35} />
          </RoundedBox>
        </mesh>
      </group>

      {/* =================================================================== */}
      {/* 2. 前面板金屬防塵沖孔網與 3 顆進氣風扇 (Front Mesh Panel & 3x Intake Fans) */}
      {/* 依據參考圖 1：高穿透黑色金屬網、左側極細垂直霓虹線條、3 顆垂直排列進氣風扇 */}
      {/* =================================================================== */}
      <group position={[0, 0, 1.08]}>
        {/* 前置消光黑邊框導角 */}
        <mesh position={[0, 0, 0]}>
          <RoundedBox args={[1.02, 2.26, 0.05]} radius={0.03} smoothness={4}>
            <meshStandardMaterial color="#181A20" metalness={0.5} roughness={0.3} />
          </RoundedBox>
        </mesh>

        {/* 前置大面積透氣金屬沖孔網 (Front Perforated Mesh Screen) */}
        <mesh position={[0, 0, 0.026]}>
          <planeGeometry args={[0.88, 2.12]} />
          <meshStandardMaterial
            color="#14161B"
            metalness={0.55}
            roughness={0.65}
            transparent={true}
            opacity={0.88}
          />
        </mesh>

        {/* 前面板左側極致俐落垂直科技藍發光飾條 (Sleek Cyan Vertical LED Strip) */}
        <mesh position={[-0.45, 0, 0.028]}>
          <boxGeometry args={[0.008, 2.1, 0.006]} />
          <meshStandardMaterial
            color="#00E5FF"
            emissive="#00E5FF"
            emissiveIntensity={2.5}
            roughness={0.1}
          />
        </mesh>

        {/* 前置 3 顆 120mm 黑色靜音進氣風扇 (透過沖孔網隱約可見真實轉動，完美還原圖 1) */}
        {[0.62, 0.0, -0.62].map((yOffset, idx) => (
          <group key={`front-fan-${idx}`} position={[0, yOffset, -0.06]} rotation={[0, 0, 0]}>
            <FanBlades radius={0.25} color="#1E232B" bladeCount={9} />
          </group>
        ))}
      </group>

      {/* =================================================================== */}
      {/* 3. 左側全景強化玻璃側透與角落黑化手擰螺絲 (Left Tempered Glass Side Panel) */}
      {/* 依據參考圖 1, 2, 3：高透光鋼化玻璃、清晰展示內部硬體、四枚角落螺絲 */}
      {/* =================================================================== */}
      <group position={[-0.53, 0, 0]}>
        <mesh>
          <RoundedBox args={[0.02, 2.22, 2.05]} radius={0.025} smoothness={4}>
            <meshPhysicalMaterial
              color="#FFFFFF"
              transmission={0.96}
              thickness={0.025}
              roughness={0.04}
              ior={1.52}
              reflectivity={0.6}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              metalness={0.02}
            />
          </RoundedBox>
        </mesh>

        {/* 四枚角落高質感黑色金屬滾花手擰螺絲 (Black Knurled Thumbscrews) */}
        {[
          [-0.015, 0.98, 0.88],
          [-0.015, -0.98, 0.88],
          [-0.015, 0.98, -0.88],
          [-0.015, -0.98, -0.88],
        ].map((pos, idx) => (
          <mesh key={`thumb-screw-${idx}`} position={pos} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.028, 0.028, 0.016, 20]} />
            <meshStandardMaterial color="#1E222A" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* =================================================================== */}
      {/* 4. ATX 主機板 (ATX Motherboard - 靠右側背板安裝) */}
      {/* 黑色霧面電路板、銀色螺絲、VRM 鋁合金散熱片、ATX 24Pin 與 USB 3.0 插槽 */}
      {/* =================================================================== */}
      <group position={[0.42, 0.25, 0]}>
        {/* PCB 主機板基板 */}
        <mesh position={[0, 0, 0]}>
          <RoundedBox args={[0.025, 1.48, 1.36]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#101216" metalness={0.6} roughness={0.45} />
          </RoundedBox>
        </mesh>

        {/* 9 枚鍍銀主機板固定銅柱螺絲 (Motherboard Standoff Screws - 參見圖 3) */}
        {[
          [-0.56, 0.58], [0, 0.58], [0.56, 0.58],
          [-0.56, 0],    [0, 0],    [0.56, 0],
          [-0.56, -0.58],[0, -0.58],[0.56, -0.58]
        ].map(([zp, yp], sIdx) => (
          <mesh key={`mb-screw-${sIdx}`} position={[-0.016, yp, zp]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.014, 0.014, 0.006, 16]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.95} roughness={0.15} />
          </mesh>
        ))}

        {/* CPU 供電 VRM 鋁合金散熱片組 (銀灰色拉絲金屬塊 - 參見圖 3) */}
        {/* 左側 VRM 散熱塊 */}
        <mesh position={[-0.035, 0.38, -0.25]}>
          <RoundedBox args={[0.05, 0.44, 0.16]} radius={0.008} smoothness={4}>
            <meshStandardMaterial color="#64748B" metalness={0.9} roughness={0.2} />
          </RoundedBox>
        </mesh>
        {/* 上方 VRM 散熱塊 */}
        <mesh position={[-0.035, 0.58, -0.06]}>
          <RoundedBox args={[0.05, 0.14, 0.32]} radius={0.008} smoothness={4}>
            <meshStandardMaterial color="#64748B" metalness={0.9} roughness={0.2} />
          </RoundedBox>
        </mesh>

        {/* 8-Pin CPU EPS 供電插槽 (左上角) */}
        <mesh position={[-0.02, 0.62, -0.48]}>
          <boxGeometry args={[0.025, 0.06, 0.1]} />
          <meshStandardMaterial color="#1E232B" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* 4 組 DDR4/DDR5 記憶體插槽與經典雙通道綠色 PCB 記憶體 (RAM DIMMs - 參見圖 3) */}
        <group position={[-0.025, 0.38, 0.2]}>
          {/* 4 條 DIMM 黑色插槽底座 */}
          {[0, 0.055, 0.11, 0.165].map((zOff, dIdx) => (
            <mesh key={`dimm-slot-${dIdx}`} position={[0, 0, zOff]}>
              <boxGeometry args={[0.016, 0.54, 0.032]} />
              <meshStandardMaterial color="#1A1D24" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
          {/* 安裝於第 2 與第 4 插槽的雙通道綠色 PCB 記憶體條 (經典綠板、銀色卡扣、黑顆粒晶片) */}
          {[0.055, 0.165].map((zOff, rIdx) => (
            <group key={`ram-stick-${rIdx}`} position={[-0.012, 0, zOff]}>
              {/* 綠色記憶體 PCB 板 (Green PCB - 完美還原圖 3) */}
              <mesh>
                <boxGeometry args={[0.008, 0.46, 0.026]} />
                <meshStandardMaterial color="#15803D" roughness={0.35} metalness={0.2} />
              </mesh>
              {/* 上下銀色固定卡榫 (Silver Latch Clips) */}
              <mesh position={[0, 0.23, 0]}>
                <boxGeometry args={[0.012, 0.04, 0.028]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.95} roughness={0.15} />
              </mesh>
              <mesh position={[0, -0.23, 0]}>
                <boxGeometry args={[0.012, 0.04, 0.028]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.95} roughness={0.15} />
              </mesh>
              {/* 記憶體 DRAM 黑顆粒顆粒 */}
              {[-0.15, -0.05, 0.05, 0.15].map((yp, cIdx) => (
                <mesh key={`dram-chip-${cIdx}`} position={[-0.006, yp, 0]}>
                  <boxGeometry args={[0.004, 0.06, 0.018]} />
                  <meshStandardMaterial color="#0B0D11" metalness={0.8} roughness={0.25} />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* 24-Pin ATX 主電源插槽 (黑色雙排端子 - 位於主板右側邊緣，參見圖 3) */}
        <mesh position={[-0.025, 0.32, 0.52]}>
          <boxGeometry args={[0.028, 0.28, 0.075]} />
          <meshStandardMaterial color="#1E232A" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* 前置 USB 3.0 19-Pin 內部連接埠 (經典寶藍色插座 - 位於 24Pin 下方) */}
        <mesh position={[-0.025, 0.08, 0.52]}>
          <boxGeometry args={[0.028, 0.09, 0.07]} />
          <meshStandardMaterial color="#2563EB" metalness={0.6} roughness={0.3} />
        </mesh>

        {/* 晶片組與 M.2 SSD 鋁合金散熱裝甲塊 (Chipset & M.2 Heatsink - 主板右下方) */}
        <mesh position={[-0.03, -0.36, 0.34]}>
          <RoundedBox args={[0.04, 0.24, 0.32]} radius={0.008} smoothness={4}>
            <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
          </RoundedBox>
        </mesh>
        {/* 主板底側 Front Panel 針腳群 */}
        <mesh position={[-0.02, -0.62, 0.12]}>
          <boxGeometry args={[0.018, 0.04, 0.44]} />
          <meshStandardMaterial color="#1E293B" metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* =================================================================== */}
      {/* 5. CPU 銀色單塔空冷散熱器 (Silver Aluminum Tower Air Cooler) */}
      {/* 依據參考圖 1, 2, 3：密集銀色鋁鰭片塔、頂部熱導管末端、前方外掛 120mm 黑色靜音風扇 */}
      {/* =================================================================== */}
      <group position={[0.22, 0.62, -0.06]}>
        {/* 散熱器單塔銀色鋁合金鰭片主體 (Silver Heatsink Tower Body) */}
        <mesh position={[0, 0, 0]}>
          <RoundedBox args={[0.34, 0.58, 0.34]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.22} />
          </RoundedBox>
        </mesh>

        {/* 橫向金屬散熱片刻線細節 (Horizontal Cooling Fin Ridges) */}
        {Array.from({ length: 9 }).map((_, fIdx) => (
          <mesh key={`fin-ridge-${fIdx}`} position={[0, -0.24 + fIdx * 0.06, 0]}>
            <boxGeometry args={[0.344, 0.008, 0.344]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </mesh>
        ))}

        {/* 頂部 6 根純銅/鍍鎳熱導管凸出端帽 (Heat Pipe Tips - 參見圖 1, 2, 3) */}
        {[
          [-0.08, -0.09], [0, -0.09], [0.08, -0.09],
          [-0.08, 0.09],  [0, 0.09],  [0.08, 0.09]
        ].map(([xp, zp], hpIdx) => (
          <mesh key={`heatpipe-${hpIdx}`} position={[xp, 0.3, zp]}>
            <cylinderGeometry args={[0.014, 0.014, 0.024, 16]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.95} roughness={0.15} />
          </mesh>
        ))}

        {/* 散熱塔前側外掛 120mm 黑色散熱風扇 (Front-Mounted Tower Fan) */}
        <group position={[0, 0, 0.2]}>
          {/* 風扇外框 */}
          <mesh position={[0, 0, 0]}>
            <RoundedBox args={[0.36, 0.36, 0.045]} radius={0.015} smoothness={4}>
              <meshStandardMaterial color="#1E232B" metalness={0.7} roughness={0.3} />
            </RoundedBox>
          </mesh>
          {/* 金屬鐵絲風扇扣具 (Wire Fan Clips - 扣在散熱塔兩側) */}
          <mesh position={[-0.185, 0, -0.08]}>
            <boxGeometry args={[0.01, 0.28, 0.16]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.95} roughness={0.1} />
          </mesh>
          <mesh position={[0.185, 0, -0.08]}>
            <boxGeometry args={[0.01, 0.28, 0.16]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.95} roughness={0.1} />
          </mesh>
          {/* 旋轉葉片 */}
          <group position={[0, 0, 0.025]}>
            <FanBlades radius={0.16} color="#181B22" bladeCount={7} />
          </group>
        </group>
      </group>

      {/* =================================================================== */}
      {/* 6. 水平安裝高階獨立顯示卡 (Flagship Horizontal Mount GPU) */}
      {/* 依據參考圖 1, 2, 3：水平插在主機板 PCIe 插槽、頂部深色金屬背板、側邊銀色散熱排、4 道橫向百葉凹槽、側邊 8Pin 供電、底緣冷藍 LED 霓虹燈帶 */}
      {/* =================================================================== */}
      <group position={[0.12, 0.06, 0]}>
        {/* 顯卡主體核心結構 (長 1.46, 高 0.22, 寬 0.48) */}
        <mesh position={[0, 0, 0]}>
          <RoundedBox args={[0.48, 0.22, 1.46]} radius={0.015} smoothness={4}>
            <meshStandardMaterial color="#20242C" metalness={0.8} roughness={0.25} />
          </RoundedBox>
        </mesh>

        {/* 顯卡頂部強化金屬背板 (Top Backplate - 深灰金屬拉絲與導角) */}
        <mesh position={[0, 0.115, 0]}>
          <RoundedBox args={[0.47, 0.012, 1.44]} radius={0.01} smoothness={4}>
            <meshStandardMaterial color="#1E232B" metalness={0.85} roughness={0.25} />
          </RoundedBox>
        </mesh>

        {/* 顯卡左側展示面 (Facing Left Tempered Glass)：銀色散熱鰭片與 4 道水平長條進氣百葉窗 */}
        <group position={[-0.245, 0, 0]}>
          {/* 銀色鋁合金側邊散熱框 */}
          <mesh>
            <boxGeometry args={[0.015, 0.19, 1.4]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* 4 道水平深邃橫向散熱百葉槽 (4 Horizontal Louvre Grooves - 完美還原圖 1, 2, 3) */}
          {[-0.045, -0.015, 0.015, 0.045].map((yOff, lIdx) => (
            <mesh key={`gpu-louvre-${lIdx}`} position={[-0.009, yOff, -0.1]}>
              <boxGeometry args={[0.005, 0.016, 0.68]} />
              <meshStandardMaterial color="#111317" metalness={0.7} roughness={0.4} />
            </mesh>
          ))}
          {/* 側邊側透微霓虹光條 (Sleek Horizontal Cyan LED Strip along bottom edge) */}
          <mesh position={[-0.01, -0.095, 0]}>
            <boxGeometry args={[0.008, 0.014, 1.25]} />
            <meshStandardMaterial
              color="#00E5FF"
              emissive="#00E5FF"
              emissiveIntensity={2.5}
              roughness={0.1}
            />
          </mesh>
          {/* 顯卡側邊 8-Pin PCIe 電源供電接頭與插座 (8-Pin Power Connector) */}
          <group position={[-0.012, 0.075, 0.35]}>
            <mesh>
              <boxGeometry args={[0.02, 0.045, 0.09]} />
              <meshStandardMaterial color="#0B0D11" metalness={0.8} roughness={0.25} />
            </mesh>
            {/* 黑色編織供電線束 (Power Cables curving down into PSU basement) */}
            <mesh position={[-0.02, -0.14, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 0.24, 16]} />
              <meshStandardMaterial color="#15171C" roughness={0.6} />
            </mesh>
          </group>
        </group>

        {/* 顯卡後置雙槽金屬檔板 (Rear Dual-Slot Expansion Bracket - 連接至機殼後方) */}
        <mesh position={[0.08, 0, -0.74]}>
          <RoundedBox args={[0.28, 0.22, 0.02]} radius={0.005} smoothness={2}>
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </RoundedBox>
        </mesh>
      </group>

      {/* =================================================================== */}
      {/* 7. 後置 120mm 排氣風扇 (Rear Exhaust Silent Fan) */}
      {/* 依據參考圖 2, 3：安裝於後方蜂巢沖孔區前方，黑色風扇框、真實轉動葉片 */}
      {/* =================================================================== */}
      <group position={[0.1, 0.58, -0.98]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0, 0]}>
          <RoundedBox args={[0.42, 0.42, 0.045]} radius={0.02} smoothness={4}>
            <meshStandardMaterial color="#1E232B" metalness={0.7} roughness={0.3} />
          </RoundedBox>
        </mesh>
        <group position={[0, 0, 0.025]}>
          <FanBlades radius={0.19} color="#181B22" bladeCount={9} />
        </group>
      </group>

      {/* =================================================================== */}
      {/* 8. 底部電源供應器遮罩艙 (Bottom PSU Shroud & Basement) */}
      {/* 依據參考圖 1, 2, 3：全幅消光黑下隔板、頂部走線過線圈、前端通風槽、側面長條冷藍科技光帶 */}
      {/* =================================================================== */}
      <group position={[0, -0.84, 0]}>
        {/* 電源隔艙主體鋼板 */}
        <mesh>
          <RoundedBox args={[0.98, 0.46, 2.06]} radius={0.018} smoothness={4}>
            <meshStandardMaterial color="#1A1D24" metalness={0.45} roughness={0.35} />
          </RoundedBox>
        </mesh>

        {/* 頂面走線開孔與橡膠穿線環 (Cable Pass-Through Grommet Cutout - 靠近主板側) */}
        <mesh position={[0.18, 0.232, 0.15]}>
          <planeGeometry args={[0.22, 0.12]} rotation={[-Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#0B0D11" metalness={0.7} roughness={0.5} />
        </mesh>

        {/* 頂面前端散熱百葉通風孔 (Front Top Louvered Vent) */}
        <mesh position={[0, 0.232, 0.72]}>
          <planeGeometry args={[0.55, 0.35]} rotation={[-Math.PI / 2, 0, 0]} />
          <meshStandardMaterial color="#12151B" metalness={0.6} roughness={0.6} />
        </mesh>

        {/* 側面長條細緻冷藍科技霓虹線條 (Horizontal Cyan Neon Strip - 完美還原圖 1, 2, 3) */}
        <mesh position={[-0.495, 0.08, 0]}>
          <boxGeometry args={[0.008, 0.012, 1.8]} />
          <meshStandardMaterial
            color="#00E5FF"
            emissive="#00E5FF"
            emissiveIntensity={2.5}
            roughness={0.1}
          />
        </mesh>
      </group>

      {/* =================================================================== */}
      {/* 9. 底部 4 個矩形防震減震機殼腳座 (Chassis Rectangular Feet) */}
      {/* 依據參考圖 1, 2, 3：四角矩形腳柱、消光黑、底部橡膠減震墊圈 */}
      {/* =================================================================== */}
      {[
        [0.4, -1.18, 0.86],
        [-0.4, -1.18, 0.86],
        [0.4, -1.18, -0.86],
        [-0.4, -1.18, -0.86],
      ].map((pos, idx) => (
        <group key={`chassis-foot-${idx}`} position={pos}>
          {/* 金屬腳墊柱體 */}
          <mesh>
            <RoundedBox args={[0.13, 0.06, 0.15]} radius={0.01} smoothness={2}>
              <meshStandardMaterial color="#181A20" metalness={0.5} roughness={0.35} />
            </RoundedBox>
          </mesh>
          {/* 底部橡膠防滑抗震襯墊 */}
          <mesh position={[0, -0.032, 0]}>
            <boxGeometry args={[0.11, 0.008, 0.13]} />
            <meshStandardMaterial color="#0B0D11" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * 外部 GLB 模型動態載入元件 (若傳入 modelUrl 則啟用，具備自動居中、材質透明度優化與風扇旋轉動畫)
 */
function ExternalGLBModel({ url, scale = 1.65, position = [0, -0.05, 0] }) {
  const { scene } = useGLTF(url);
  const fansRef = useRef([]);

  useEffect(() => {
    if (scene) {
      const fans = [];
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            const matName = (child.material.name || '').toLowerCase();
            if (matName.includes('glass') || child.name.toLowerCase().includes('panel')) {
              child.material.transparent = true;
              child.material.opacity = 0.35;
              child.material.roughness = 0.05;
            }
          }
        }
        if (child.name && (child.name.includes('FAN_Thermaltake_Blades') || child.name === 'fan')) {
          fans.push(child);
        }
      });
      fansRef.current = fans;
    }
  }, [scene]);

  useFrame((_, delta) => {
    fansRef.current.forEach((fan) => {
      fan.rotateZ(delta * 10);
    });
  });

  return (
    <Center position={position}>
      <primitive object={scene} scale={scale} />
    </Center>
  );
}

/**
 * 主 3D 畫布組件 (Modern PC Builder 亮眼展示視角與柔和攝影棚光影)
 */
export default function PCBuilderCanvas({
  isMobile = false,
  modelUrl = '/models/free_gaming_pc.glb',
  modelScale = 1.65,
  modelPosition = [0, -0.05, 0],
}) {
  const [autoRotateActive, setAutoRotateActive] = useState(true);

  return (
    <CanvasErrorBoundary fallback={<WorkstationFallback />}>
      <div className="pc-builder-canvas-container" style={{ position: 'relative', width: '100%', height: '100%' }}>
        <Canvas
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            backgroundColor: '#F5F8FC',
          }}
          dpr={[1, 1.5]}
          /* 初始視角精準對應參考圖 1 的 3/4 英雄視角 (同時清楚展示前網 3 風扇與左側玻璃內部硬體) */
          camera={{ position: [-3.4, 1.35, 4.0], fov: isMobile ? 48 : 40 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl, scene }) => {
            gl.setClearColor('#F5F8FC', 1);
            scene.background = new THREE.Color('#F5F8FC');
          }}
        >
          {/* 背景純淨明亮淺藍白 */}
          <color attach="background" args={['#F5F8FC']} />

          {/* ================================================================= */}
          {/* 專業攝影棚柔和照明系統 (Soft Studio Light for PC Builder Showcase) */}
          {/* ================================================================= */}
          <ambientLight intensity={0.9} color="#FFFFFF" />
          {/* 主照射光 (照亮左側玻璃內部主機板、塔散與顯卡) */}
          <directionalLight position={[-6, 6, 5]} intensity={2.0} color="#FFFFFF" />
          {/* 輔助輪廓光 (勾勒機殼背板與頂部輪廓) */}
          <directionalLight position={[6, 7, 4]} intensity={1.2} color="#E2E8F0" />
          {/* 正面進氣網打光 */}
          <directionalLight position={[0, 4, 7]} intensity={1.4} color="#FFFFFF" />
          {/* 背後逆光 */}
          <directionalLight position={[0, 2, -6]} intensity={1.1} color="#93C5FD" />
          {/* 機殼內部冷色環境微光 (點綴水藍色光影) */}
          <pointLight position={[0.0, 0.2, 0.0]} intensity={1.8} color="#00E5FF" distance={3.5} />

          {/* 3D 電腦主機模型 */}
          {modelUrl ? (
            <Suspense fallback={<BuiltInPCTower />}>
              <ExternalGLBModel url={modelUrl} scale={modelScale} position={modelPosition} />
            </Suspense>
          ) : (
            <BuiltInPCTower />
          )}

          {/* 地面柔和接觸陰影 (ContactShadows - 緊貼腳墊 Y = -1.21) */}
          <ContactShadows
            position={[0, -1.21, 0]}
            opacity={0.55}
            scale={6.5}
            blur={2.4}
            far={3.8}
            color="#0F172A"
          />

          {/* 360 度滑鼠拖曳旋轉與縮放控制器 (原生支援拖曳暫停自轉、釋放恢復自轉) */}
          <OrbitControls
            enableDamping={true}
            dampingFactor={0.06}
            autoRotate={autoRotateActive}
            autoRotateSpeed={0.8}
            minDistance={3.0}
            maxDistance={8.0}
            minPolarAngle={Math.PI / 4.5}
            maxPolarAngle={Math.PI / 1.85}
            enableZoom={true}
            enablePan={false}
          />
        </Canvas>

        {/* =================================================================== */}
        {/* 互動提示標籤 (PC Builder Interactive HUD Pill) */}
        {/* =================================================================== */}
        <div className="pc-3d-hint-pill" aria-label="3D 控制提示">
          <span className="pc-3d-hint-icon" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.19" />
            </svg>
          </span>
          <span className="pc-3d-hint-text">按住左鍵 360° 旋轉 · 滾輪縮放</span>
          <button
            type="button"
            className="pc-3d-action-btn"
            title={autoRotateActive ? '暫停自動旋轉' : '恢復自動旋轉'}
            onClick={() => setAutoRotateActive((prev) => !prev)}
          >
            {autoRotateActive ? '暫停旋轉' : '自動旋轉'}
          </button>
        </div>
      </div>
    </CanvasErrorBoundary>
  );
}

// 預先載入 3D 模型
useGLTF.preload('/models/free_gaming_pc.glb');
