import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui';
import {
  dayMonth,
  getStatus,
  shortDate,
  STATUS_COLORS,
  type EntryMap,
  type ProgressField,
} from '@/content/progress-fields';
import { chartLayout } from '@/lib/progress';
import { useFonts } from '@/theme/text-size';
import { colors, lineHeightFor } from '@/theme/tokens';

/*
 * Column chart of one tracked item over a period (7 or 30 days): native
 * port of the web's components/ProgressChart.jsx, with the same drawing
 * units, so it looks the same at any width. Tapping a day spells out that
 * day's answer under the chart. Screen readers get the whole period read
 * out as one description, like the web's role="img" label.
 */
const WIDTH = 340;
const AXIS_CHAR_W = 10; // about 10 units per character at the 17-unit label size
const AXIS_PAD = 14;
const TOP = 10;
const PLOT_H = 150;
const DAY_H = 48;

const GRID = '#e2e8f0';
// SVG text on the web build would otherwise fall back to a serif font
const FONT = Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', default: undefined });
const BASELINE = '#a0aec0';

export function ProgressChart({ field, days, entryMap }: { field: ProgressField; days: string[]; entryMap: EntryMap }) {
  const fonts = useFonts();
  const [selected, setSelected] = useState<string | null>(null);
  const [boxW, setBoxW] = useState(0);

  // Selection belongs to the period on show: drop it when the days change
  const [shownDays, setShownDays] = useState(days);
  if (shownDays !== days) {
    setShownDays(days);
    setSelected(null);
  }

  const axisW = Math.max(...field.options.map((o) => o.length)) * AXIS_CHAR_W + AXIS_PAD;
  const chart = chartLayout(field, days, entryMap, {
    width: WIDTH,
    axisW,
    top: TOP,
    plotH: PLOT_H,
    dayH: DAY_H,
    maxBarW: 24,
    radius: 4,
  });
  const scale = boxW / WIDTH;

  const summary = days.map((date) => `${shortDate(date)}: ${entryMap[date]?.[field.id] || 'not recorded'}`).join(', ');

  const selectedValue = selected ? entryMap[selected]?.[field.id] : null;
  const selectedStatus = selectedValue ? getStatus(selectedValue, field) : null;
  const readout = { fontSize: fonts.sm, lineHeight: lineHeightFor(fonts.sm, 1.5), color: colors.textMuted };

  return (
    <View style={styles.wrap}>
      <View
        onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
        style={{ height: chart.height * scale }}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${field.label}, ${days.length} days. ${summary}`}>
        {boxW > 0 && (
          <Svg width={boxW} height={chart.height * scale} viewBox={`0 0 ${WIDTH} ${chart.height}`}>
            {chart.columns.map((col) =>
              col.date === selected ? (
                <Rect
                  key={`sel-${col.date}`}
                  x={col.x}
                  y={TOP}
                  width={chart.band}
                  height={PLOT_H + DAY_H}
                  rx={6}
                  fill="rgba(31,78,121,0.08)"
                />
              ) : null
            )}

            {/* Gridline and label for every possible answer */}
            {chart.levels.map(({ option, y }) => (
              <Line key={`grid-${option}`} x1={axisW} x2={WIDTH} y1={y} y2={y} stroke={GRID} strokeWidth={1} />
            ))}
            {chart.levels.map(({ option, y }) => (
              <SvgText
                fontFamily={FONT}
                key={`label-${option}`}
                x={axisW - 8}
                y={y + 6}
                textAnchor="end"
                fontSize={17}
                fontWeight="600"
                fill={colors.textMuted}>
                {option}
              </SvgText>
            ))}

            <Line x1={axisW} x2={WIDTH} y1={chart.baseline} y2={chart.baseline} stroke={BASELINE} strokeWidth={1.5} />

            {chart.columns.map((col) => {
              const [weekday, dayNum] = shortDate(col.date).split(' ');
              const [tickDay, tickMonth] = dayMonth(col.date).split(' ');
              // Keep the last date label inside the chart's right edge
              const labelX = chart.everyDay ? col.cx : Math.min(col.cx, WIDTH - 18);
              return (
                <G key={col.date}>
                  {col.bar ? (
                    <Path d={col.bar.path} fill={col.bar.color} />
                  ) : (
                    // A dash is too busy across 30 days; the gap says enough there
                    chart.everyDay && (
                      <SvgText
                fontFamily={FONT}
                        x={col.cx}
                        y={chart.baseline - 8}
                        textAnchor="middle"
                        fontSize={18}
                        fontWeight="700"
                        fill={colors.textMuted}>
                        –
                      </SvgText>
                    )
                  )}
                  {col.showDate && (
                    <>
                      {!chart.everyDay && (
                        <Line
                          x1={col.cx}
                          x2={col.cx}
                          y1={chart.baseline}
                          y2={chart.baseline + 5}
                          stroke={BASELINE}
                          strokeWidth={1.5}
                        />
                      )}
                      <SvgText
                fontFamily={FONT}
                        x={labelX}
                        y={chart.baseline + 20}
                        textAnchor="middle"
                        fontSize={15}
                        fontWeight="800"
                        fill={colors.text}>
                        {chart.everyDay ? weekday : tickDay}
                      </SvgText>
                      <SvgText
                fontFamily={FONT}
                        x={labelX}
                        y={chart.baseline + 40}
                        textAnchor="middle"
                        fontSize={15}
                        fontWeight="600"
                        fill={colors.textMuted}>
                        {chart.everyDay ? dayNum : tickMonth}
                      </SvgText>
                    </>
                  )}
                </G>
              );
            })}
          </Svg>
        )}

        {/* Tap areas: each covers the whole day, not just the column */}
        {boxW > 0 && (
          <View
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants">
            {chart.columns.map((col) => (
              <Pressable
                key={col.date}
                testID={`day-${col.date}`}
                onPress={() => setSelected(selected === col.date ? null : col.date)}
                style={{
                  position: 'absolute',
                  left: col.x * scale,
                  top: TOP * scale,
                  width: chart.band * scale,
                  height: (PLOT_H + DAY_H) * scale,
                }}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.readout} accessibilityLiveRegion="polite">
        {selected ? (
          <AppText style={readout}>
            <AppText style={{ fontWeight: '700', color: colors.text }}>{shortDate(selected)}:</AppText>{' '}
            {selectedValue || 'Not recorded'}
            {selectedStatus ? '  ' : ''}
          </AppText>
        ) : (
          <AppText style={readout}>Tap a day to see your answer.</AppText>
        )}
        {selectedStatus && (
          <View style={[styles.swatch, { backgroundColor: STATUS_COLORS[selectedStatus] }]} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  readout: { flexDirection: 'row', alignItems: 'center', marginTop: 4, minHeight: 30 },
  swatch: { width: 14, height: 14, borderRadius: 7 },
});
