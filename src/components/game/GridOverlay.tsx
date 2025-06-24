// src/components/game/GridOverlay.tsx
import React, {JSX, memo } from 'react';
import Svg, { Line } from 'react-native-svg';

export type GridOverlayProps = {
    width: number;
    height: number;
    cols?: number;
    rows?: number;
    stroke?: string;
    strokeWidth?: number;
};

const GridOverlay = ({
                         width,
                         height,
                         cols = 10,
                         rows = 10,
                         stroke = 'rgba(0,0,0,0.15)',
                         strokeWidth = 1,
                     }: GridOverlayProps) => {
    const cellW = width / cols;
    const cellH = height / rows;

    const lines: JSX.Element[] = [];

    // vertikal
    for (let i = 0; i <= cols; i++) {
        const x = i * cellW;
        lines.push(
            <Line
                key={`v-${i}`}
                x1={x}
                y1={0}
                x2={x}
                y2={height}
                stroke={stroke}
                strokeWidth={strokeWidth}
            />,
        );
    }

    // horizontal
    for (let j = 0; j <= rows; j++) {
        const y = j * cellH;
        lines.push(
            <Line
                key={`h-${j}`}
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke={stroke}
                strokeWidth={strokeWidth}
            />,
        );
    }

    return <Svg width={width} height={height}>{lines}</Svg>;
};

export default memo(GridOverlay);
