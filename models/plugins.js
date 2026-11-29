function toJSONPlugin(schema, hiddenFields = []) {
    schema.set('toJSON', {
        virtuals: true,
        versionKey: false,
        transform: (doc, ret) => {
            ret.id = ret._id?.toString();
            delete ret._id;

            hiddenFields.forEach(field => {
                delete ret[field];
            });

            return ret;
        }
    });
}

module.exports = {
    toJSONPlugin
};
