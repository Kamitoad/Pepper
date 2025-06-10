// src/components/game/floor.tsx
import React from 'react'
import { Text, View, PixelRatio } from 'react-native'
import { gameStyles } from '../../styles/gameStyles'
import { FurnitureTemplate, UserFurniture } from '../../models/Tower'
import GridOverlay from './GridOverlay'
import { GestureDetector, Gesture } from 'react-native-gesture-handler'
import { FurnitureItem } from './FurnitureItem'
import {PlacedItem} from "../../hooks/useDragAndDrop";

type HoverPos = {
    cellX: number
    cellY: number
    valid: boolean
}

type FloorProps = {
    floor: any
    width: number
    height: number
    buildMode?: boolean
    placedItems?: PlacedItem[]
    hoverPos?: HoverPos | null
    hoverSize?: { w: number; h: number } | null
    onPlaceGesture: (item: PlacedItem) => Gesture
}

export function Floor({
                          floor,
                          width,
                          height,
                          buildMode = false,
                          placedItems = [],
                          hoverPos,
                          hoverSize,
                          onPlaceGesture,
                      }: FloorProps) {
    const cols = 10
    const rows = 10

    const rawCellW = width / cols
    const rawCellH = height / rows
    const cellW = PixelRatio.roundToNearestPixel(rawCellW)
    const cellH = PixelRatio.roundToNearestPixel(rawCellH)
    const extraX = PixelRatio.roundToNearestPixel((width - cellW * cols) / 2)
    const extraY = PixelRatio.roundToNearestPixel((height - cellH * rows) / 2)


    const highlights =
        buildMode &&
        hoverPos &&
        hoverSize
            ? Array.from({ length: hoverSize.h }, (_, dy) =>
                Array.from({ length: hoverSize.w }, (_, dx) => {
                    const left = extraX + (hoverPos.cellX + dx) * cellW
                    const top = extraY + (hoverPos.cellY + dy) * cellH
                    return (
                        <View
                            key={`hl-${dx}-${dy}`}
                            style={{
                                position: 'absolute' as const,
                                left,
                                top,
                                width: cellW,
                                height: cellH,
                                backgroundColor: hoverPos.valid
                                    ? 'rgba(255,165,0,0.4)'
                                    : 'rgba(255,0,0,0.4)',
                            }}
                        />
                    )
                })
            ).flat()
            : []

    return (
        <View style={[gameStyles.floor, { width, height, position: 'relative' }]}>
            {buildMode && (
                <View
                    style={{
                        position: 'absolute' as const,
                        left: extraX,
                        top: extraY,
                        width: cellW * cols,
                        height: cellH * rows,
                    }}
                >
                    <GridOverlay width={cellW * cols} height={cellH * rows} cols={cols} rows={rows} />
                </View>
            )}

            {highlights}

            <Text style={gameStyles.floorTitle}>Etage {floor.level}</Text>

            {placedItems.map(pi => {
                // **nur** pi.id als Key – bleibt gleich, auch wenn sich pos_x/pos_y ändern
                const furnitureProps = {
                    item: pi,
                    layout: { width, height },
                    gridCols: cols,
                    gridRows: rows,
                }
                if (buildMode) {
                    const gesture = onPlaceGesture(pi)
                    return (
                        <GestureDetector key={pi.id} gesture={gesture}>
                            <FurnitureItem {...furnitureProps} />
                        </GestureDetector>
                    )
                }
                return <FurnitureItem key={pi.id} {...furnitureProps} />
            })}
        </View>
    )
}
