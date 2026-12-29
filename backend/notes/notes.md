# Anotações do Spring Framework

## @RestController
A anotação `@RestController` é usada para criar controladores RESTful. Ela combina as funcionalidades de `@Controller` e `@ResponseBody`, permitindo que os métodos retornem dados diretamente no corpo da resposta HTTP.

## @RequestMapping
A anotação `@RequestMapping` é usada para mapear requisições HTTP para métodos específicos em um controlador. Pode ser aplicada a classes e métodos para definir a URL e o método HTTP (GET, POST, etc.) que devem ser atendidos.

## @Autowired
A anotação `@Autowired` é usada para injeção de dependência automática. Ela permite que o Spring resolva e injete automaticamente os beans necessários em um ponto específico da aplicação, como um campo, um construtor ou um método setter.

## @Component
A anotação `@Component` é um estereótipo genérico para declarar um bean gerenciado pelo Spring. Qualquer classe anotada com `@Component` será detectada automaticamente pelo Spring durante a varredura de componentes e registrada no contexto da aplicação.

## @Service
A anotação `@Service` é um estereótipo específico para a camada de serviço. Ela é uma especialização de `@Component` e indica que a classe fornece alguma funcionalidade de serviço. É usada para marcar a classe como um bean de serviço no Spring.

## @RestControllerAdvice
A anotação `@RestControllerAdvice` é usada para tratar exceções em controladores RESTful. Ela combina as funcionalidades de `@ControllerAdvice` e `@ResponseBody`, permitindo que métodos anotados com `@ExceptionHandler` retornem dados diretamente no corpo da resposta HTTP.