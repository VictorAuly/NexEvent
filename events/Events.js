const Sequelize = require('sequelize')
const connection = require('../database/database')

const Events = connection.define('events',{
    id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    title:{
        type: Sequelize.STRING,
        allowNull: false
    },
    date:{
        type: Sequelize.DATE,
        allowNull: false
    },
    location:{
        type: Sequelize.STRING,
        allowNull: false
    },
    body:{
        type: Sequelize.TEXT,
        allowNull: false
    },
    banner: {
        type: Sequelize.STRING,
        allowNull: true 
    }
})

//  Events.sync({force:true})

module.exports = Events