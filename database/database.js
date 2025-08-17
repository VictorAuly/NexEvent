const Sequelize = require('sequelize')

const connection = new Sequelize('PJFinal', 'root', '1234',{
    host:'localhost',
    dialect:'mysql'
})
//nome do banco// usuario// senha// Json{tipo de conhexao// tipo do banco}

module.exports = connection