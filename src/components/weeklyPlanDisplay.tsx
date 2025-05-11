import React from 'react';
import {ScrollView, View, Text, StyleSheet, Button} from 'react-native';
import {saveWeeklyPlan} from "../services/weekplanner";

type DayPlan = {
    title: string;
    start: string;    // ISO-String oder bereits "HH:mm"
    duration: string; // z.B. "30min" oder "1h"
};

type WeeklyPlan = Record<string, DayPlan[]>;

type Props = {
    plan: WeeklyPlan;
};


export default function WeeklyPlanDisplay({ plan }: Props) {
    const sortedKeys = Object.keys(plan).sort((a, b) => {
        const [da, ma, ya] = a.split('.').map(Number);
        const [db, mb, yb] = b.split('.').map(Number);
        return new Date(ya, ma - 1, da).getTime() - new Date(yb, mb - 1, db).getTime();
    });

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.header}>Geplanter Wochenplan (KI)</Text>

            {sortedKeys.map(dateKey => (
                <View key={dateKey} style={styles.dayContainer}>
                    <Text style={styles.dayTitle}>{dateKey}</Text>

                    {plan[dateKey]?.length ? (
                        // ← Hier sortieren wir innerhalb des Tages nach start-Zeit:
                        [...plan[dateKey]]
                            .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
                            .map((item, idx) => {
                                let timeLabel = item.start;
                                if (item.start.includes('T')) {
                                    const dt = new Date(item.start);
                                    timeLabel = dt.toLocaleTimeString(undefined, {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    });
                                }
                                return (
                                    <View key={idx} style={styles.item}>
                                        <Text style={styles.itemTitle}>{item.title}</Text>
                                        <Text style={styles.itemDetail}>
                                            {timeLabel} • {item.duration}
                                        </Text>
                                    </View>
                                );
                            })
                    ) : (
                        <Text style={styles.noItems}>Keine geplanten Einträge</Text>
                    )}
                </View>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container:     { padding: 16 },
    header:        { fontSize: 20, fontWeight: 'bold', marginBottom: 24, textAlign: 'center' },
    dayContainer: { marginBottom: 20 },
    dayTitle:     { fontSize: 18, fontWeight: '600', marginBottom: 6, color: '#444' },
    item:         { backgroundColor: '#eef6ff', padding: 10, borderRadius: 6, marginBottom: 6 },
    itemTitle:    { fontSize: 16, fontWeight: '500' },
    itemDetail:   { fontSize: 13, color: '#666' },
    noItems:      { color: '#aaa', fontStyle: 'italic' },
});
