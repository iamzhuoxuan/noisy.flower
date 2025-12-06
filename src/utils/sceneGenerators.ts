import type { ParticleData } from '../types';

// 字母路径数据 - YIMENG
const letterPaths: { [key: string]: (x: number, y: number, scale: number) => number[][] } = {
  Y: (offsetX, offsetY, scale) => {
    const points: number[][] = [];
    // Y的两条斜线汇聚到中心，然后一条竖线向下
    for (let t = 0; t <= 1; t += 0.02) {
      // 左上到中心
      points.push([offsetX + (-0.4 + t * 0.4) * scale, offsetY + (0.5 - t * 0.5) * scale]);
      // 右上到中心
      points.push([offsetX + (0.4 - t * 0.4) * scale, offsetY + (0.5 - t * 0.5) * scale]);
      // 中心向下
      points.push([offsetX, offsetY + (-t * 0.5) * scale]);
    }
    return points;
  },
  I: (offsetX, offsetY, scale) => {
    const points: number[][] = [];
    for (let t = 0; t <= 1; t += 0.02) {
      // 竖线
      points.push([offsetX, offsetY + (0.5 - t) * scale]);
      // 上横线
      points.push([offsetX + (-0.2 + t * 0.4) * scale, offsetY + 0.5 * scale]);
      // 下横线
      points.push([offsetX + (-0.2 + t * 0.4) * scale, offsetY - 0.5 * scale]);
    }
    return points;
  },
  M: (offsetX, offsetY, scale) => {
    const points: number[][] = [];
    for (let t = 0; t <= 1; t += 0.02) {
      // 左竖线
      points.push([offsetX - 0.4 * scale, offsetY + (0.5 - t) * scale]);
      // 左斜线
      points.push([offsetX + (-0.4 + t * 0.4) * scale, offsetY + (0.5 - t * 0.5) * scale]);
      // 右斜线
      points.push([offsetX + (t * 0.4) * scale, offsetY + (t * 0.5) * scale]);
      // 右竖线
      points.push([offsetX + 0.4 * scale, offsetY + (0.5 - t) * scale]);
    }
    return points;
  },
  E: (offsetX, offsetY, scale) => {
    const points: number[][] = [];
    for (let t = 0; t <= 1; t += 0.02) {
      // 竖线
      points.push([offsetX - 0.3 * scale, offsetY + (0.5 - t) * scale]);
      // 上横线
      points.push([offsetX + (-0.3 + t * 0.5) * scale, offsetY + 0.5 * scale]);
      // 中横线
      points.push([offsetX + (-0.3 + t * 0.4) * scale, offsetY]);
      // 下横线
      points.push([offsetX + (-0.3 + t * 0.5) * scale, offsetY - 0.5 * scale]);
    }
    return points;
  },
  N: (offsetX, offsetY, scale) => {
    const points: number[][] = [];
    for (let t = 0; t <= 1; t += 0.02) {
      // 左竖线
      points.push([offsetX - 0.35 * scale, offsetY + (0.5 - t) * scale]);
      // 斜线
      points.push([offsetX + (-0.35 + t * 0.7) * scale, offsetY + (0.5 - t) * scale]);
      // 右竖线
      points.push([offsetX + 0.35 * scale, offsetY + (0.5 - t) * scale]);
    }
    return points;
  },
  G: (offsetX, offsetY, scale) => {
    const points: number[][] = [];
    for (let t = 0; t <= 1; t += 0.015) {
      // C形弧线
      const angle = -Math.PI * 0.3 + t * Math.PI * 1.6;
      points.push([
        offsetX + Math.cos(angle) * 0.4 * scale,
        offsetY + Math.sin(angle) * 0.5 * scale
      ]);
      // 内横线
      if (t > 0.5) {
        points.push([offsetX + (0.4 - (t - 0.5) * 0.8) * scale, offsetY]);
      }
    }
    return points;
  },
};

// 生成YIMENG字母场景
export function generateYimengScene(): ParticleData {
  const positions: number[] = [];
  const colors: number[] = [];
  const scatterPositions: number[] = [];

  const letters = 'YIMENG';
  const letterWidth = 1.0;
  const totalWidth = letters.length * letterWidth;
  const startX = -totalWidth / 2 + letterWidth / 2;

  const particlesPerLetter = 3000;

  for (let i = 0; i < letters.length; i++) {
    const letter = letters[i];
    const offsetX = startX + i * letterWidth;
    const pathFunc = letterPaths[letter];

    if (pathFunc) {
      const pathPoints = pathFunc(offsetX, 0, 0.8);

      for (let j = 0; j < particlesPerLetter; j++) {
        // 随机选择路径上的一个点
        const point = pathPoints[Math.floor(Math.random() * pathPoints.length)];
        // 添加一些随机偏移让字母更饱满
        const offsetNoise = 0.08;
        const x = point[0] + (Math.random() - 0.5) * offsetNoise;
        const y = point[1] + (Math.random() - 0.5) * offsetNoise;
        const z = (Math.random() - 0.5) * 0.15;

        positions.push(x, y, z);

        // 浪漫的粉紫色渐变
        const gradient = i / letters.length;
        const r = 0.95 - gradient * 0.15;
        const g = 0.55 + gradient * 0.2;
        const b = 0.75 + gradient * 0.15;

        colors.push(r, g, b, 0.95);

        // 散射位置
        const scatterR = 5 + Math.random() * 5;
        const scatterTheta = Math.random() * Math.PI * 2;
        const scatterPhi = Math.acos(2 * Math.random() - 1);
        scatterPositions.push(
          scatterR * Math.sin(scatterPhi) * Math.cos(scatterTheta),
          scatterR * Math.sin(scatterPhi) * Math.sin(scatterTheta),
          scatterR * Math.cos(scatterPhi)
        );
      }
    }
  }

  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    scatterPositions: new Float32Array(scatterPositions),
    count,
  };
}

// 生成粉色鲜花场景
export function generatePinkFlowerScene(): ParticleData {
  const positions: number[] = [];
  const colors: number[] = [];
  const scatterPositions: number[] = [];

  const particleCount = 20000;

  // 生成3朵花，一排排列
  const flowerCount = 3;
  const particlesPerFlower = Math.floor(particleCount / flowerCount);

  for (let f = 0; f < flowerCount; f++) {
    // 花的位置 - 水平一排排列
    const flowerX = (f - 1) * 2.2; // -2.2, 0, 2.2
    const flowerY = 0;
    const flowerZ = (Math.random() - 0.5) * 0.3;
    const flowerScale = 0.8 + Math.random() * 0.15; // 更大的花

    // 花瓣数量
    const petalCount = 5 + Math.floor(Math.random() * 3);

    for (let i = 0; i < particlesPerFlower; i++) {
      let x, y, z;
      let r, g, b;

      const partType = Math.random();

      if (partType < 0.75) {
        // 花瓣
        const petalIndex = Math.floor(Math.random() * petalCount);
        const petalAngle = (petalIndex / petalCount) * Math.PI * 2;

        // 花瓣形状 - 椭圆形
        const t = Math.random();
        const petalLength = 0.6 * flowerScale;
        const petalWidth = 0.25 * flowerScale;

        const localX = t * petalLength;
        const localY = Math.sin(t * Math.PI) * petalWidth * (Math.random() * 0.5 + 0.5);

        // 旋转到花瓣位置
        x = flowerX + localX * Math.cos(petalAngle) - localY * Math.sin(petalAngle);
        y = flowerY + localX * Math.sin(petalAngle) + localY * Math.cos(petalAngle);
        z = flowerZ + (Math.random() - 0.5) * 0.1;

        // 粉色系花瓣
        const pinkVariant = Math.random();
        if (pinkVariant < 0.4) {
          // 浅粉色
          r = 1.0;
          g = 0.7 + Math.random() * 0.2;
          b = 0.8 + Math.random() * 0.15;
        } else if (pinkVariant < 0.7) {
          // 玫瑰粉
          r = 0.95;
          g = 0.5 + Math.random() * 0.15;
          b = 0.65 + Math.random() * 0.1;
        } else {
          // 桃粉色
          r = 1.0;
          g = 0.6 + Math.random() * 0.2;
          b = 0.7 + Math.random() * 0.15;
        }
      } else if (partType < 0.9) {
        // 花蕊
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.random() * 0.15 * flowerScale;
        x = flowerX + radius * Math.cos(angle);
        y = flowerY + radius * Math.sin(angle);
        z = flowerZ + Math.random() * 0.1;

        // 金黄色花蕊
        r = 1.0;
        g = 0.85 + Math.random() * 0.1;
        b = 0.3 + Math.random() * 0.2;
      } else {
        // 花茎和叶子
        const stemT = Math.random();
        x = flowerX + (Math.random() - 0.5) * 0.05;
        y = flowerY - stemT * 1.2 * flowerScale;
        z = flowerZ + (Math.random() - 0.5) * 0.05;

        // 绿色
        r = 0.2 + Math.random() * 0.1;
        g = 0.5 + Math.random() * 0.2;
        b = 0.2 + Math.random() * 0.1;
      }

      positions.push(x, y, z);
      colors.push(r, g, b, 0.92);

      // 散射位置
      const scatterR = 4 + Math.random() * 6;
      const scatterTheta = Math.random() * Math.PI * 2;
      const scatterPhi = Math.acos(2 * Math.random() - 1);
      scatterPositions.push(
        scatterR * Math.sin(scatterPhi) * Math.cos(scatterTheta),
        scatterR * Math.sin(scatterPhi) * Math.sin(scatterTheta),
        scatterR * Math.cos(scatterPhi)
      );
    }
  }

  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
    scatterPositions: new Float32Array(scatterPositions),
    count,
  };
}

// 场景生成器映射
export const sceneGenerators = [
  { name: 'YIMENG', generator: generateYimengScene },
  { name: 'Pink Flowers', generator: generatePinkFlowerScene },
];
