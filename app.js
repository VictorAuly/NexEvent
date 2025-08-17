const express = require('express')
const app = express()
const bodyParser = require('body-parser')
const connection = require('./database/database')
const EventsController = require('./events/EventsController')
const UserController = require('./users/UserController')
const { setUser } = require('./middleware/GlobalMiddleware')
const cookieParser = require('cookie-parser')

app.use(cookieParser())

//banco de dados
connection.authenticate().then(()=>{
    console.log('Conexao feita com o banco de dados')
}).catch((msgErro)=>{
    console.log(msgErro )
})

//middleware
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(setUser)

//estou dizendo para o express usar o ejs como view engine
app.set('view engine', 'ejs')
app.use(express.static('public'))

//body-parser
app.use(bodyParser.urlencoded({extended: false}))
app.use(bodyParser.json())

//Router
app.use('/', EventsController)
app.use('/', UserController)


app.listen(8080, (err)=>{
    if(err){
        console.log('Aconteceu algum erro'+ err)
    }else{
        console.log('Servidor está rodando na porta 8080')
    }
})