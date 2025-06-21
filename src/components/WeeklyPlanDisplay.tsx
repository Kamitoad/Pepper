import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Icon } from 'react-native-paper';

export type DayPlan = {
  title: string;
  type: 'habit' | 'task' | 'google';
  start: string; // ISO-Datum (oder RFC-3339) der Start-Zeit
  duration: string;
  todoId?: number;
};

type Props = {
  plan: Record<string, (DayPlan & { instanceId: number })[]>; // multi-select props
  selectionMode?: boolean;
  selectedIds?: number[];
  onLongSelect?: (id: number) => void;
  onToggleSelect?: (id: number) => void;
  onExitEditMode?: () => void;
};
const parseGermanDate = (d: string) => {
  const [day, month, year] = d.split('.').map(Number);
  return new Date(year, month - 1, day);
};

export default function WeeklyPlanDisplay({
  plan,
  selectionMode = false,
  selectedIds = [],
  onLongSelect,
  onToggleSelect,
  onExitEditMode,
}: Props) {
  /**
   * Sort keys once so the render order is deterministic.
   */
  const sortedDates = Object.keys(plan).sort(
    (a, b) => parseGermanDate(a).getTime() - parseGermanDate(b).getTime(),
  );

  return (
    <View style={styles.container}>
      {selectionMode && <View style={{ marginTop: 70 }}></View>}
      <Text style={styles.header}>Geplanter Wochenplan (KI)</Text>
      {sortedDates.map(dateKey => {
        const dateObj = parseGermanDate(dateKey);
        const weekday = dateObj.toLocaleDateString('de-DE', {
          weekday: 'long',
        });
        const prettyDate = `${weekday}, ${dateKey}`;

        const dayEvents = plan[dateKey] ?? [];
        const orderedEvents = dayEvents
          .slice()
          .sort(
            (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime(),
          );

        return (
          <View key={dateKey} style={styles.dayWrapper}>
            <View style={styles.dayCard}>
              <Text style={styles.dayHeader}>{prettyDate}</Text>

              {orderedEvents.length > 0 ? (
                orderedEvents.map(event => {
                  const isSelectable = event.type !== 'google';
                  return (
                    <View
                      key={event.instanceId}
                      style={
                        selectionMode && !isSelectable
                          ? styles.disabledCard
                          : undefined
                      }
                    >
                      <PlanCard
                        event={event}
                        selectionMode={selectionMode}
                        isSelected={
                          isSelectable && selectedIds.includes(event.instanceId)
                        }
                        onLongPress={
                          isSelectable
                            ? () => onLongSelect?.(event.instanceId)
                            : undefined
                        }
                        onPress={
                          isSelectable
                            ? () => onToggleSelect?.(event.instanceId)
                            : undefined
                        }
                      />
                    </View>
                  );
                })
              ) : (
                <Text style={styles.noItems}>Keine geplanten Einträge</Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

type PlanCardProps = {
  event: DayPlan & { instanceId: number };
  selectionMode?: boolean;
  isSelected?: boolean;
  onLongPress?: () => void;
  onPress?: () => void;
};

function PlanCard({
  event,
  selectionMode = false,
  isSelected = false,
  onLongPress,
  onPress,
}: PlanCardProps) {
  let iconName: string;
  let cardBackground: string;

  switch (event.type) {
    case 'habit':
      iconName = 'repeat';
      cardBackground = COLORS.habitBackground;
      break;
    case 'google':
      iconName = 'calendar';
      cardBackground = COLORS.taskBackground;
      break;
    default: // task
      iconName = 'check-circle-outline';
      cardBackground = COLORS.taskBackground;
  }

  const start = new Date(event.start);
  const timeLabel = start.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <TouchableOpacity
      style={[
        styles.cardBase,
        { backgroundColor: cardBackground },
        selectionMode && isSelected && styles.cardSelected,
      ]}
      activeOpacity={0.7}
      onLongPress={onLongPress}
      onPress={onPress}
    >
      <View style={styles.iconWrapper}>
        <Icon source={iconName} size={28} color={COLORS.accent} />
      </View>

      <View style={styles.body}>
        <Text style={styles.cardTitle}>{event.title}</Text>

        <View style={styles.metaRow}>
          <View style={styles.metaGroup}>
            <Icon source="clock-outline" size={16} color={COLORS.secondary} />
            <Text style={styles.timeLabel}>{timeLabel}</Text>
          </View>

          <View style={styles.metaGroup}>
            <Icon source="timer-outline" size={16} color={COLORS.secondary} />
            <Text style={styles.durationLabel}>{event.duration}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const COLORS = {
  primary: '#111c2d',
  secondary: '#111c2d',
  accent: '#b58763',
  taskBackground: '#ecdfd8',
  habitBackground: '#D4B8A8',
  dayBackground: '#f3e6dd',
  border: '#111c2d',
};

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------
const styles = StyleSheet.create({
  container: {
    alignItems: 'stretch',
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
    color: COLORS.primary,
  },
  dayWrapper: {
    marginBottom: 24,
    alignSelf: 'stretch',
  },
  /**
   * Tag-Container: enthält Datum + alle Events
   */
  dayCard: {
    alignSelf: 'stretch',
    backgroundColor: COLORS.dayBackground,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: COLORS.border,
    padding: 16,
  },
  dayHeader: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    color: COLORS.primary,
  },
  noItems: {
    fontStyle: 'italic',
    color: '#aaa',
  },
  cardBase: {
    alignSelf: 'stretch', // ➜ Card volle Breite
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 12,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: COLORS.border,
  },
  iconWrapper: {
    marginRight: 12,
  },
  body: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
    color: COLORS.primary,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeLabel: {
    fontSize: 14,
    color: COLORS.secondary,
    marginLeft: 4,
  },
  durationLabel: {
    fontSize: 14,
    color: COLORS.secondary,
    marginLeft: 4,
  },
  // highlight selected card
  cardSelected: {
    borderColor: COLORS.accent,
    borderWidth: 4,
  },
  selectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  selectionText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.primary,
    textAlign: 'center',
  },
  disabledCard: {
    opacity: 0.5,
  },
});
