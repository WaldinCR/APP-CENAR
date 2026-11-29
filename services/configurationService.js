const { Configuration } = require('../models');

const ITBIS_KEY = 'ITBIS';
const DEFAULT_ITBIS = '18';

async function getItbis() {
    const configuration = await Configuration.findOneAndUpdate(
        { key: ITBIS_KEY },
        {
            $setOnInsert: {
                key: ITBIS_KEY,
                value: DEFAULT_ITBIS,
                type: 'number',
                description: 'Porcentaje de ITBIS aplicado a los pedidos'
            }
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
    ).lean();

    return {
        value: Number(configuration.value),
        updatedAt: configuration.updatedAt
    };
}

async function updateItbis(value) {
    await getItbis();

    await Configuration.updateOne(
        { key: ITBIS_KEY },
        { value: String(value) },
        { runValidators: true }
    );

    return getItbis();
}

module.exports = {
    getItbis,
    updateItbis
};
