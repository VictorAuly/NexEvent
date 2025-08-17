const Sequelize = require('sequelize');
const connection = require('../database/database');
const User = require('../users/User');
const Events = require('./Events');

const Participacao = connection.define('participacoes', {
    usuario_id: {
        type: Sequelize.INTEGER,
        allowNull: false
    },
    evento_id: {
        type: Sequelize.INTEGER,
        allowNull: false
    }
});

// Relações (opcional se quiser usar depois)
Participacao.belongsTo(User, { foreignKey: 'usuario_id' });
Participacao.belongsTo(Events, { foreignKey: 'evento_id' });

// Participacao.sync({ force: true }); // use uma vez se quiser forçar criação

module.exports = Participacao;
