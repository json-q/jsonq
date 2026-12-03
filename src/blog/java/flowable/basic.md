---
title: Flowable 流程引擎-流程基础
pubDatetime: 2026-10-31
modDatetime: 2026-12-03
description: 学习流程引擎的基本使用、基本设计结构、任务流转等。
tags:
  - SpringBoot
  - Flowable
---

基于 springboot 4.x + flowable 8.0 - 基础入门

## Table of contents

## 基础入门

### 最小化基础流程部署

准备 mysql，导入 flowable 全量 maven 依赖（可按需导入，具体自行查阅官方文档）运行项目

```xml
<dependency>
    <groupId>org.flowable</groupId>
    <artifactId>flowable-spring-boot-starter</artifactId>
    <version>8.0.0</version>
</dependency>
```

最小化启动（不依赖 springboot 启动），bpmn 流程 xml 可使用 [vue-bpmn-designer](https://tsai996.github.io/vue-bpmn-designer/) 或者 [bpmn-js 官方](https://demo.bpmn.io/new) 临时导出，感谢各位的开源。

```java
public class PureJavaFlowable {
    // 连接的 url 需要添加 nullCatalogMeansCurrent=true 才能在表结构不存在的情况下自动新建表
    private static final String url = "jdbc:mysql://192.168.52.128:3306/flowable-learn?useSSL=false&serverTimezone=Asia/Shanghai&characterEncoding=utf8&allowPublicKeyRetrieval=true&nullCatalogMeansCurrent=true";

    @Test
    void PureDeployFlowable() {
        // 流程引擎配置对象，关联相关的数据源
        ProcessEngineConfiguration configuration = new StandaloneProcessEngineConfiguration()
                .setJdbcUrl(url)
                .setJdbcDriver("com.mysql.cj.jdbc.Driver")
                .setJdbcUsername("root")
                .setJdbcPassword("123456")
                // - DB_SCHEMA_UPDATE_TRUE 引擎启动时，检查并在需要时更新表结构，表不存在则创建
                // - DB_SCHEMA_UPDATE_FALSE （默认）引擎启动时，检查数据库结构的版本是否匹配当前使用版本，不匹配则抛出异常
                // - DB_SCHEMA_UPDATE_CREATE_DROP 引擎启动时，创建表，关闭时，删除表
                .setDatabaseSchemaUpdate(ProcessEngineConfiguration.DB_SCHEMA_UPDATE_TRUE);

        // 获取流程引擎对象
        ProcessEngine processEngine = configuration.buildProcessEngine();
        // 部署流程需要获取 RepositoryService
        RepositoryService service = processEngine.getRepositoryService();
        Deployment deploy = service.createDeployment()
                .addClasspathResource("process/base-process.bpmn20.xml")
                .name("基础bpmn流程图")
                .deploy();

        System.out.println("deployId: " + deploy.getId()); // deployId: 1
    }
}
```

执行后可在数据表中查阅一下表的数据

- `ACT_GE_BYTEARRAY`：记录流程定义的资源数据表，xml 和流程图的图片信息
- `ACT_RE_DEPLOYMENT`：流程部署表，记录此次的部署行为
- `ACT_RE_PROCDEF`：流程定义表，记录此次部署对应的流程定义信息

![image](../assets/flowable/basic/20261031163319.png)

> 部署 deploy 和流程定义 processDefine 的区别：一次部署可以部署多个流程定义，多个同时部署时，这些流程对应的部署 ID 是相同的。

### 表基础结构了解

这个应该结合后续的发起审批、任务流转来看，直接看应该看不懂。

- `ACT_RE`：`RE` 表示 repository，包含了流程定义和流程的静态资源（图片、规则等等）
- `ACT_RU`：`RU` 表示 runtime，包含了流程实例、任务、变量、异步任务等运行中的数据，flowable 仅会在流程执行过程中存储，流程结束会自动删除相关数据，可以确保运行时表的占用空间更小。
- `ACT_HI`：`HI` 表示 history，包含流程的历史数据（流程实例、变量、任务等等）
- `ACT_GE`：`GE` 表示 general，通用数据。
- `ACT_ID`：`ID` 表示 identity，包含用户、组、角色、授权等等（基本不用）

| 表分类       | 表名                | 说明                                                 |
| ------------ | ------------------- | ---------------------------------------------------- |
| 一般数据     |                     |                                                      |
|              | ACT_GE_PROPERTY     | 系统相关属性                                         |
|              | ACT_GE_BYTEARRAY    | 通用的流程部署和流程资源存储                         |
| 流程历史数据 |                     |                                                      |
|              | ACT_HI_ACTINST      | 历史流程实例（最粗粒度仅记录流程开始和结束时间）     |
|              | ACT_HI_PROCINST     | 历史流程实例（最细粒度各节点包含线、分支条件等）     |
|              | ACT_HI_TASKINST     | 历史任务实例（中等粒度，记录任务节点信息，不包含线） |
|              | ACT_HI_VARINST      | 历史流程运行中的变量信息                             |
|              | ACT_HI_ATTACHMENT   | 历史流程附件                                         |
|              | ACT_HI_COMMENT      | 历史说明性信息                                       |
|              | ACT_HI_DETAIL       | 历史流程运行中的细节信息                             |
|              | ACT_HI_IDENTITYLINK | 历史流程运行中的用户关系                             |
| 流程定义表   |                     |                                                      |
|              | ACT_RE_DEPLOYMENT   | 记录此次的部署行为（一次可部署多个流程定义）         |
|              | ACT_RE_MODEL        | 模型信息                                             |
|              | ACT_RE_PROCDEF      | 已部署的流程定义                                     |
| 运行实例表   |                     |                                                      |
|              | ACT_RU_EVENT_SUBSCR | 运行时事件                                           |
|              | ACT_RU_EXECUTION    | 运行时流程执行实例                                   |
|              | ACT_RU_IDENTITYLINK | 运行时用户关系，存储任务节点参与者相关信息           |
|              | ACT_RU_JOB          | 运行时作业                                           |
|              | ACT_RU_TASK         | 运行时任务                                           |
|              | ACT_RU_VARIABLE     | 运行时的实例变量                                     |

用户表用户组不使用，因为正常项目开发不会使用 flowable 来创建和管理用户。

#### 部署

部署后相关的表：`ACT_RE_DEPLOYMENT` `ACT_GE_BYTEARRAY` `ACT_RE_PROCDEF`，其中 deployment 和 processdef 是一对多的关系，一次部署可以部署多个流程定义

#### 流程启动

当启动一个流程实例后，会在 `ACT_RU_*` 对应的表中操作，运行时实例涉及以下 10 张表：

- `ACT_RU_DEADLETTER_JOB` 正在运行中的任务
- `ACT_RU_EVENT_SUBSCR` 运行时事件
- `ACT_RU_EXECUTION` 运行时流程实例
- `ACT_RU_HISTORY_JOB` 历史作业表
- `ACT_RU_IDENTITYLINK` 运行时用户关系
- `ACT_RU_JOB` 运行时作业
- `ACT_RU_TASK` 运行时任务
- `ACT_RU_VARIABLE` 运行时变量
- `ACT_RU_SUSPENDED_JOB` 暂停的作业表
- `ACT_RU_TIMER_JOB` 定时任务表

当一个流程实例启动时，直接会影响到的表有 `ACT_RU_EXECUTION` `ACT_RU_TASK` `ACT_RU_VARIABLE` `ACT_RU_IDENTITYLINK`

#### 流程结束

当流程完成时，`ACT_RU_*` 相关表的数据就会被清空掉，因为已经不属于运行时了，相对的，可以在 `ACT_HI_*` 相关表进行查询，具体可见上方的表结构

### SpringBoot 流程部署

```yaml
server:
  port: ${SERVER_PORT:9999}
spring:
  application:
    name: flowable-learn-java
  datasource:
    url: ${FLOW_DB_URL:jdbc:mysql://192.168.52.128:3306/flowable-learn?useSSL=false&serverTimezone=Asia/Shanghai&characterEncoding=utf8&allowPublicKeyRetrieval=true&nullCatalogMeansCurrent=true}
    username: ${FLOW_DB_USERNAME:root}
    password: ${FLOW_DB_PASSWORD:123456}
    driver-class-name: com.mysql.cj.jdbc.Driver
    type: com.alibaba.druid.pool.DruidDataSource

flowable:
  database-schema-update: true
  async-executor-activate: false # 关闭定时任务

logging:
  level:
    org:
      flowable: debug
```

```java
@SpringBootTest
class FlowableLearnJavaApplicationTests {

    // @Autowired
    // private ProcessEngine processEngine;

    @Autowired
    private RepositoryService service;

    // 部署流程实例
    @Test
    void deployFlow() {
        // RepositoryService service = processEngine.getRepositoryService();
        Deployment deploy = service.createDeployment()
                .addClasspathResource("process/base-process.bpmn20.xml")
                .name("基础bpmn流程图")
                .deploy();
        System.out.println("deployId: " + deploy.getId()); // deployId: 1
    }
}
```

### flowable service 的设计模式

所有的 service 都可以从 ProcessEngine 中获取，也可以通过 @Autowired 直接注入相关容器

![image](../assets/flowable/basic/20261101153445.png)

基于源码也可以看到能够获取到的 service

![image](../assets/flowable/basic/20261101161251.png)

本质上内部也是调用的这些 getService() 方法

![image](../assets/flowable/basic/20261101161854.png)

### 启动已部署的流程实例

- 其中 processId 为 `ACT_RE_PROCDEF` 表中的 `ID_` 列的值，processKey 为 `ACT_RE_PROCDEF` 表中的 `KEY_` 列的值。
- processKey 在前端绘制流程图时，可以手动指定，不指定则 bpmn-js 会自动生成，手动指定时，要保证 key 的唯一性。

```java
@SpringBootTest
class FlowableLearnJavaApplicationTests {
    @Autowired
    private RuntimeService runtimeService;

    // 启动流程实例
    @Test
    void startFLow() {
        // 流程中的分支条件
        Map<String, Object> variables = new HashMap<>();
        variables.put("money", 500);

        String processId = "Process_2a9ten7:1:39d9dc9b-d543-11f1-982b-00e04c3600d6";
        String processKey = "Process_2a9ten7";
        // 根据流程实例 id 启动流程实例
        ProcessInstance processInstance = runtimeService.startProcessInstanceById(processId, variables);
        // 或者 根据流程实例 key 启动流程实例
        // runtimeService.startProcessInstanceByKey(processKey);
    }
}
```

![image](../assets/flowable/basic/20261031232012.png)

基于当前的流程设计图，启动流程实例后，就会走到 “部门负责人 张三” 处，此时可以观察以下几张数据表等等（有好多张表）

- `ACT_RU_TASK`：当前位于节点的信息，流转时，删除当前节点，插入下一个节点。流程结束时，彻底删除
- `ACT_RU_EXECUTION`：流程发起时，插入两条（一根一子，并行网关是一根二子），其中根不变，子始终指向当前的活跃节点。流程结束时，彻底删除
- `ACT_RU_VARIABLE`：流程实例的变量信息。流程结束时，删除
- `ACT_HI_PROCINST`：最粗粒度的流程实例信息，记录流程实例的开始和结束时间等
- `ACT_HI_ACTINST`：最细化的流程的完整轨迹（开始节点 → 连线 → 部门负责 ...）

流程定义和流程实例的区别：

- 流程定义：类似 Java 中的类，即流程的部署
- 流程实例：类似 Java 中的对象，即流程的启动（发起），可以根据一个流程定义启动很多个流程实例

### 获取审批任务

比如要获取某人的待审批任务

```java
@SpringBootTest
class FlowableLearnJavaApplicationTests {
    @Autowired
    private TaskService taskService;

    // 查询流程中的用户
    @Test
    void findUserFlowInfo(){
        // 任务实例操作都是通过 taskService 实现
        // 获取到 ACT_RU_TASK 中 assignee 字段是 zhangsan 的记录
        List<Task> tasks = taskService.createTaskQuery()
                .taskAssignee("zhangsan") // 指定查询条件
                .list();
        /**
         * ==> Preparing: SELECT RES.* from ACT_RU_TASK RES WHERE RES.ASSIGNEE_ = ? order by RES.ID_ asc
         * ==> Parameters: zhangsan(String)
         * <==      Total: 1
         * [Task[id=401730cb-d544-11f1-a7dc-00e04c3600d6, key=Activity_03nuo6n, name=部门负责人, processInstanceId=4013fc74-d544-11f1-a7dc-00e04c3600d6, executionId=4014bfc7-d544-11f1-a7dc-00e04c3600d6, processDefinitionId=Process_2a9ten7:1:39d9dc9b-d543-11f1-982b-00e04c3600d6]]
         */
        System.out.println(tasks);
    }
}
```

### 完成审批任务

流转到下一阶段

```java
// 任务审批处理
@Test
void completeTask(){
    // 根据 taskId 完成审批
    taskService.complete("401730cb-d544-11f1-a7dc-00e04c3600d6"); // taskId
}
```

此时再观察 `ACT_RU_TASK` 表，会发现数据变成了下一个节点的信息，而且 taskId 也变了，说明当前节点完成后已删除，流转到下个节点时插入了一个新的节点数据

![image](../assets/flowable/basic/20261101151627.png)

再将新的 taskId 完成，此流程就结束了，此时 `ACT_RU_TASK` 表数据的相关数据就清空了，而在 `ACT_HI_ACTINST` 可以看到完整的流程走向。

![image](../assets/flowable/basic/20261101152505.png)

### 流程的挂起和激活

部署后的流程默认是激活状态，如果暂时不想使用此流程，可以将流程定义进行挂起，无法启动新的流程任务，**但是不会影响已经启动的流程实例**。

```java
// 流程的挂起和激活 流程定义肯定是单个的，将流程定义挂起，也就挂起了基于此定义的所有任务
@Test
void suspendedTask() {
    // ACT_RE_PROCDEF 表中的 ID_
    String defId = "Process_2a9ten7:1:39d9dc9b-d543-11f1-982b-00e04c3600d6";
    // 先查询到需要挂起的流程定义信息
    ProcessDefinition processDefinition = repositoryService.createProcessDefinitionQuery()
            .processDefinitionId(defId)
            .singleResult();

    boolean isSuspended = processDefinition.isSuspended(); // 是否已挂起
    if (isSuspended) {
        // 激活流程 SUSPENSION_STATE = 1
        repositoryService.activateProcessDefinitionById(defId);
    } else {
        // 挂起流程 SUSPENSION_STATE = 2
        // 此时再发起流程就会抛异常 Cannot start process instance. Process definition 新建流程 (id = Process_2a9ten7:1:39d9dc9b-d543-11f1-982b-00e04c3600d6) is suspended
        repositoryService.suspendProcessDefinitionById(defId);
    }
}
```

挂起后，`ACT_RE_PROCDEF` 中的 `SUSPENSION_STATE_` 列的值变成了 2，重新激活后变成 1。

如果需要挂起已运行中的流程实例，可以使用以下方式。

```java
// 挂起已发起的流程实例
@Test
void suspendedInstance() {
    // ACT_RU_TASK 中的 PROC_INST_ID_
    String instanceId = "b26e258d-d5d1-11f1-8dc7-00e04c3600d6";
    // 挂起流程实例 ACT_RU_TASK 的 SUSPENSION_STATE=2
    // 此时去完成任务会报错 Cannot complete a suspended task
    runtimeService.suspendProcessInstanceById(instanceId);
    // 激活流程实例
    // runtimeService.activateProcessInstanceById(instanceId);
}
```

### 任务分配

顾名思义，每个节点总得有人审批，那这个人是提前预设好的，就该张三批，还是说根据条件来判断由张三还是李四批，就这样。

#### 固定分配

就是直接指定节点的审批人员，什么情况下都是这个人批，这个没啥说的。

#### 表达式分配

flowable 使用 UEL 进行表达式解析。

![image](../assets/flowable/basic/20261102223706.png)

值表达式：以占位符 `${assignee}` `${myBean.leader}` 这种格式来动态指定节点的审批人员，可以直接通过 `complete(taskId, variables)` 的第二个参数传入

```java
@Test
void completeTask() {
    // zhangsan 审批完成该 ${assignee} 这个节点的话
    // 如果不指定这个变量，审批到这个节点就报错 Unknown property used in expression: ${assignee}

    // 指定 ${assignee} 方式如下：
    HashMap<String, Object> variables = new HashMap<>();
    variables.put("assignee", "lisi");
    taskService.complete("1449302e-d6c8-11f1-9cbf-00e04c3600d6", variables);
}
```

方法表达式：`${myBean.getLeader()}` `${myBean.getLeader("abc")}`，需要在 Bean 上声明 `@Component` 作为容器，flowable 在执行时会自动扫描。

```java
// Bean 容器方法
@Component
public class MyBean {
    public String getGM() {
        return "wangwu";
    }
}

@Test
void completeTask() {
    // 什么都不需要做，flowable 会自动扫描容器中的方法，并执行
    taskService.complete("1449302e-d6c8-11f1-9cbf-00e04c3600d6");
}
```

#### 任务监听器

flowable 提供了 4 种任务监听器

- create（创建）:任务被创建且所有的任务属性设置完成后才触发
- assignment（指派）：任务被分配给某个办理人之后触发，比如 A 的节点审批完才会触发给下一个节点分配 B 办理人
- complete（完成）：配置了监听器的上一个任务完成时触发
- delete（删除）：任务即将被删除前触发（completeTask 正常完成时也会删除当前数据插入新的，因此也会触发）

![image](../assets/flowable/basic/20261106222634.png)

具体生命周期是：assignment -> create -> complete -> delete

监听器是需要指定到具体的项目源码目录下的实体类的，而实体类需要实现 `TaskListener` 接口

```java
package com.my.flowablelearn.listener;

// 相对的，监听器的文件路径必须流程配置中的路径保持一致
public class MyListener01 implements TaskListener {
    @Override
    public void notify(DelegateTask delegateTask) {
        System.out.println("MyListener01 监听器执行: " + delegateTask.getEventName());
        // 由于指定了 create 阶段，所以这里也需要判断 create
        if (EVENTNAME_CREATE.equals(delegateTask.getEventName())) {
            // 可以在监听器中更改分配人
            delegateTask.setAssignee("Jackie Chan");
        }
    }
}
```

发起一个审批，查找控制台日志，此时是没有 print 打印信息的，说明 Listener 在此阶段没有执行。这是正常的，因为只在 <审批人 2> 的 create 阶段配置的，而 create 阶段是上一个节点完成后触发的。

此时流程在<审批人 1> 节点，完成后再查找日志，就会找到对应的打印。此时再查看 `ACT_RU_TASK` 表，原本 <审批人 2> 分配的 lisi，但是现在变成了 Jackie Chan，因为我们在 Listener 中修改了分配人。

![image](../assets/flowable/basic/20261106224609.png)

#### 任务监听器的最常见场景

可以先看下这个流程图以及描述，来理解为什么需要使用任务监听器。

![image](../assets/flowable/basic/20261203225248.png)

在图中已经把场景说的很清楚了，在国内，从申请人的角度来说，我发起了流程，下一步应该是在部门负责人。

但是：代码（flowable）不这么认为，或者说 bpmn 的哲学并不这么认为。它认为你这一步也是一个任务节点，自然也需要审批。因此：当流程实例在创建后，审批节点其实是 【申请人】，我们需要手动调用一次 `complete(taskId)` 来将节点推进到下一步。

而每个流程图都需要写这个是比较麻烦且容易遗漏的，因此，可以使用任务监听器来完成。监听流程实例的 `create` 阶段，当创建后，自动执行 `complete` 将节点从申请人推进到下一节点。

## 流程操作方式

### 流程变量

#### 全局变量和局部变量

开始的入门案例也使用了流程变量，比如 `money >=15000` 时走 A 分支，否则走 B 分支。，这里的 money 就是流程变量。还有表达式中的 `${assignee}` 来动态的指定审批人，这个 assignee 也是流程变量。只要是通过 variables 参数传入的变量，就会在任务完成前保存在 `ACT_RU_VARIABLE` 表中。

```java
@Test
void startFLow() {
    Map<String, Object> variables = new HashMap<>();
    variables.put("money", 15000); // // 流程中的分支条件
    // variables.put("assignee", "jsq");// 动态指定节点的审批人

    String processId = "Process_2a9ten7:1:39d9dc9b-d543-11f1-982b-00e04c3600d6";
    ProcessInstance processInstance = runtimeService.startProcessInstanceById(processId, variables);
}
```

- 通常情况下，默认设置的流程变量是全局变量，也可以设置流程实例的局部变量和并行任务的局部变量，此时 `EXECUTION_ID_` 列的值可能会由于情况不同而改变，具有隔离性（全局变量下，`EXECUTION_ID_` 列的值始终和 `PROC_INST_ID_` 列的值相同）
- 全局变量只有当整个流程结束之后才会销毁，局部变量仅针对一个任务和一个执行范围（子流程的 local 和父流程的 local 变量）
- 通过 runtimeService 和 taskService 获取/设置流程变量，可以在流程未结束的任意时刻向流程变量中添加数据。其中通过 taskService 设置的局部变量，流程变量表会绑定 taskId，只跟当前节点有关，**在当前任务节点完成时删除对应的局部变量**。

```java
@Test
void getProcessVariables() {
    String executionId = "b26e258d-d5d1-11f1-8dc7-00e04c3600d6";
    Map<String, Object> variables = runtimeService.getVariables(executionId);

    // {money=15000, initiator=null} 这里的 initiator 应该是发起人，在发起的时候调用 identityService.setAuthenticatedUserId(userId)
    // initiator 的作用就是标记发起人，比如流程退回时给发起人
    System.out.println(variables);

    //也可以通过 taskId 获取流程变量
    // Map<String, Object> variables1 = taskService.getVariables("4d9a46ad-d6ca-11f1-9110-00e04c3600d6");
    // System.out.println(variables1);
}

@Test
void setProcessVariables() {
    String executionId = "b26e258d-d5d1-11f1-8dc7-00e04c3600d6";
    runtimeService.setVariable(executionId, "var1", "123");
    // 设置局部变量
    runtimeService.setVariableLocal(executionId, "runtimeLocalVar1", "runtimeLocalVar1");

    // 通过 taskService 绑定的局部变量，只跟当前节点有关，当前节点完成时删除对应的局部变量
    String taskId = "4d9a46ad-d6ca-11f1-9110-00e04c3600d6";
    taskService.setVariable(taskId, "taskVar1", "taskVar1");
    taskService.setVariableLocal(taskId, "taskLocalVar1", "taskLocalVar1");
}
```

#### 历史变量

`ACT_HI_VARINST` 表中保存了流程变量的历史数据，包括全局变量和局部变量，只要是设置的变量，当流程结束时，这里就会保存一份数据。

## 身份服务

### 候选人

候选人和多人会签还不太一样，候选人需要认领之后，才能作为审批人去处理待办任务。也就是说，默认情况下，存在候选人的节点是没有处理人的，必须要认领才能处理。

![image](../assets/flowable/basic/20261122164408.png)

这个流程图很简单，两个审批节点，部门领导候选人是 zhangsan、lisi、wangwu，多人之间是 `,` 分割的。公司领导候选人是 qianqi。

然后发起流程，此时查看`ACT_HI_IDENTITYLINK` 表，就会看到一些不一样的数据，TYPE 列的值为 `candidate`，其中还关联了当前节点的 `TASK_ID_` 列的值。这个就是部门领导的候选者。

![image](../assets/flowable/basic/20261122165202.png)

这个时候，当前节点的审批人是空的

![image](../assets/flowable/basic/20261122170857.png)

#### 认领（拾取）

多个候选人，只有一个人能成为审批人。通过 `taskService.claim(taskId, userId)` 来认领。如果认领后不想处理了，也可以归还此任务 `taskService.unclaim(taskId)`。

```java
// 根据候选人查询待办信息
@Test
void findTaskByCandidateUser() {
    // 根据当前人为候选人的任务信息
    List<Task> tasks = taskService.createTaskQuery()
            .taskCandidateUser("zhangsan")
            .list();
    System.out.println(tasks);

    Task task = tasks.get(0);
    // 让 zhangsan 认领这个审批任务
    taskService.claim(task.getId(), "zhangsan");
    // taskService.unclaim(task.getId()); // 让当前认领解除（归还）
}
```

执行完之后，再去看 `ACT_RU_TASK` 表，就会看到 `ASSIGNEE_` 列的值变成了 zhangsan

![image](../assets/flowable/basic/20261122171056.png)

### 指派

指派另一个用户来处理任务。其实本质上就是把当前节点的审批人换了一下，通过 `taskService.setAssignee(taskId, userId)` 来实现。

```java
    @Test
    void setAssign() {
        List<Task> tasks = taskService.createTaskQuery()
                .taskAssignee("zhangsan")
                .list();
        System.out.println(tasks);
        Task task = tasks.get(0);

        taskService.setAssignee(task.getId(), "one piece");
    }
```

![image](../assets/flowable/basic/20261122172615.png)

## 候选人组

与候选人组相关的数据，都在 `ACT_ID_*` 的数据表中。在实际业务中，有两种方式可以使用 flowable 的候选人组：

1. 直接使用业务数据来和 flowable 进行关联
2. 将业务数据定时同步到 flowable 中的相关表中。

用的比较多的表就下边三张

| 表名                | 描述                           |
| ------------------- | ------------------------------ |
| `ACT_ID_GROUP`      | 候选组                         |
| `ACT_ID_MEMBERSHIP` | 候选组成员（用户和组的关联表） |
| `ACT_ID_USER`       | 候选用户                       |

### 用户/用户组的创建和关联

```java
// 维护用户
@Test
void createUser() {
    User user = identityService.newUser("zhangsan");
    user.setEmail("zhangsan@qq.com");
    user.setFirstName("zhang");
    user.setLastName("san");
    identityService.saveUser(user);

    User user1 = identityService.newUser("lisi");
    user1.setEmail("lisi@qq.com");
    user1.setFirstName("li");
    user1.setLastName("si");
    user1.setPassword("123456");
    user1.setDisplayName("李四");
    identityService.saveUser(user1);
}

// 维护用户组
@Test
void createGroup(){
    Group group = identityService.newGroup("SCKF");
    group.setName("市场开发部");
    group.setType("总部");
    identityService.saveGroup(group);

    Group group1 = identityService.newGroup("FLHG");
    group1.setName("法律合规部");
    group1.setType("总部");
    identityService.saveGroup(group1);
}

// 维护用户-用户组关联关系
@Test
void createMemberShip() {
    // 查询到某一个组的数据
    Group group = identityService.createGroupQuery().groupId("SCKF").singleResult();
    // 查询到用户列表
    List<User> userList = identityService.createUserQuery().list();
    userList.forEach(user -> {
        // 用户和组的绑定
        identityService.createMembership(user.getId(), group.getId());
    });
}
```

### 用户组流程

发起一个流程，可以观察到 `ACT_RU_IDENTITYLINK` 表中，有 `candidate` 类型的数据，并且 `GROUP_ID_` 列的值为 `SCKF`，表示这个任务当前是 SCKF 组的候选者。

![image](../assets/flowable/basic/20261124222600.png)

然后，需要人认领任务，就需要明确到人，从候选组中找到人。

```java
// 候选组任务查询
@Test
void findCandidateTaskAndClaim() {
    // 查询到 zhangsan 所在的用户组
    Group group = identityService.createGroupQuery()
            .groupMember("zhangsan")
            .singleResult();

    // 查询 市场开发 候选组的任务列表数据
    List<Task> tasks = taskService.createTaskQuery()
            .taskCandidateGroup("SCKF")
            .list();

    tasks.forEach(task -> {
        // 让候选组中的用户 zhangsan 来认领这些任务
        taskService.claim(task.getId(), "zhangsan");
    });
}
```
