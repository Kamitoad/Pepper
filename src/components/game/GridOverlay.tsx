
import React from 'react';
import { View } from 'react-native';

/**
 * Props for the GridOverlay component.
 * - width: total width of the overlay area in pixels
 * - height: total height of the overlay area in pixels
 * - cols: number of vertical columns (defaults to 10)
 * - rows: number of horizontal rows (defaults to 10)
 * - lineColor: color of the grid lines (defaults to light gray)
 * - lineWidth: thickness of the grid lines in pixels (defaults to 1)
 */
export type GridOverlayProps = {
  width: number;
  height: number;
  cols?: number;
  rows?: number;
  lineColor?: string;
  lineWidth?: number;
};

/**
 * GridOverlay draws a simple grid of lines over a rectangular area.
 * It renders vertical and horizontal lines at equal intervals.
 */
export default function GridOverlay({
  width,
  height,
  cols = 10,
  rows = 10,
  lineColor = 'rgba(0,0,0,0.2)',
  lineWidth = 1,
}: GridOverlayProps) {
  // Calculate the exact width and height of each cell
  const cellW = width / cols;
  const cellH = height / rows;

  // Create vertical line views at each column boundary
  const verticalLines = Array.from({ length: cols + 1 }, (_, i) => (
    <View
      key={`vertical-${i}`}
      style={{
        position: 'absolute', // position over top of parent
        left: i * cellW, // x-coordinate of this line
        top: 0, // start at top
        width: lineWidth, // use specified line thickness
        height: height, // span entire overlay height
        backgroundColor: lineColor, // use specified color
      }}
    />
  ));

  // Create horizontal line views at each row boundary
  const horizontalLines = Array.from({ length: rows + 1 }, (_, j) => (
    <View
      key={`horizontal-${j}`}
      style={{
        position: 'absolute', // overlay positioning
        left: 0, // start at left edge
        top: j * cellH, // y-coordinate of this line
        width: width, // span full overlay width
        height: lineWidth, // line thickness
        backgroundColor: lineColor, // color for lines
      }}
    />
  ));

  // Return both vertical and horizontal lines as fragments
  return (
    <>
      {verticalLines}
      {horizontalLines}
    </>
  );
}
