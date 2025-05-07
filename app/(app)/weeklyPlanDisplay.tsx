import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';

type DayPlan = {
    title: string;
    start: string;
    duration: string;
};

type WeeklyPlan = Record<string, DayPlan[]>;

type Props = {
    plan: WeeklyPlan;
};

export default function WeeklyPlanDisplay({ plan }: Props) {
    // sortiere die Keys (Datums-Strings) chronologisch
    const sortedDates = Object.keys(plan).sort((a, b) => {
        const [da, ma, ya] = a.split('.').map(Number);
        const [db, mb, yb] = b.split('.').map(Number);
        return new Date(ya, ma - 1, da).getTime() - new Date(yb, mb - 1, db).getTime();
    });

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Text style={styles.header}>Geplanter Wochenplan (KI)</Text>

            {sortedDates.map((dateKey) => (
                <View key={dateKey} style={styles.dayContainer}>
                    <Text style={styles.dayTitle}>{dateKey}</Text>

                    {plan[dateKey]?.length ? (
                        plan[dateKey].map((item, index) => (
                            <View key={index} style={styles.item}>
                                <Text style={styles.itemTitle}>{item.title}</Text>
                                <Text style={styles.itemDetail}>
                                    {item.start} • {item.duration}
                                </Text>
                            </View>
                        ))
                    ) : (
                        <Text style={styles.noItems}>Keine geplanten Einträge</Text>
                    )}
                </View>
            ))}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 16,
    },
    header: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 24,
        textAlign: 'center',
    },
    dayContainer: {
        marginBottom: 20,
    },
    dayTitle: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 6,
        color: '#444',
    },
    item: {
        backgroundColor: '#eef6ff',
        padding: 10,
        borderRadius: 6,
        marginBottom: 6,
    },
    itemTitle: {
        fontSize: 16,
        fontWeight: '500',
    },
    itemDetail: {
        fontSize: 13,
        color: '#666',
    },
    noItems: {
        color: '#aaa',
        fontStyle: 'italic',
    },
});
