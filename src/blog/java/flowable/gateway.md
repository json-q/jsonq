---
title: Flowable 流程引擎-网关
pubDatetime: 2026-11-27
modDatetime: 2026-12-13
description: 排他网关、并行网关、包容网关等
tags:
  - SpringBoot
  - Flowable
---

基于 springboot 4.x + flowable 8.0 - 网关

## Table of contents

## 排他（独占）网关

简要概括：排他网关就是多个分支只会走一个分支。如果没有一个符合条件的，则抛出异常。如果有多个符合条件的，则哪个条件声明更早，走哪个。

> 独占网关是 bpmn-js 官方的 i18n 中文叫法，但是更常叫排他/异或网关

正常情况下的流程流转，没有设置任何条件的情况下，这些顺序流其实恒为 true。

排他网关，也叫 exclusive gateway，它允许流程在某个节点上进行分支，并选择一个路径进行流转（其实类似于 `if{...} else if{...} else{...}` 逻辑）。**如果多条路径满足条件，那么会按最先定义的 xml 路径顺序流转**。毕竟 else if 也是一样的，匹配到之后就不会走之后的 else if 逻辑了。**如果一个条件都不符合，就会抛出异常**（这说明流程图设计有问题，流程已经无法进行了）。

用条件表达式来创建一个最基础的排他网关：当请假 <3 天时，部门领导批，>=3 天时，总经理审批，最后人事审批。

![image](../assets/flowable/gateway/20261127222338.png)

然后部署流程，并启动一个流程实例，因为 holiday = 3，所以会由总经理审批（李四）审批。

```java
@Test
void startFLow() {
    // 流程中的分支条件
    Map<String, Object> variables = new HashMap<>();
    variables.put("holiday", 3);
    String processId = "Process_0kpn2eo:1:0be39807-ef21-11f1-a4cc-00e04c3600d6";
    ProcessInstance processInstance = runtimeService.startProcessInstanceById(processId, variables);
}
```

## 并行网关

和排他网关刚好相反，并行网关就是同时执行多个流程分支的（**并行网关不会识别任何条件，就算设置了也会忽略**）。在流程图规范上，从分支并行多个，并需要最终聚合（出口节点和入口节点）。

如果一个流程中有多个并行网关，那么每个并行网关段都必须先汇聚，然后才能在继续分叉。

可能类似于这个：

![image](../assets/flowable/gateway/20261203223641.png)

此时创建一个基础的并行网关流程图。比如离职流程：一个员工离职，每个部门可能会负责将本部门对应职责履行，科数部负责下线员工账号，办公室负责回收固定资产（电脑），财务部负责员工的结余工资发放，每个部门可以同时办理这些事情。

![image](../assets/flowable/gateway/20261204204744.png)

当申请人节点完成时，进入并行网关，此时观察 `ACT_RU_TASK` 这张表，往常这张表每个流程只会出现一条数据，此时可以看到出现了三个节点的数据。

![image](../assets/flowable/gateway/20261204204337.png)

此时 `ACT_RU_EXECUTION` 表中，平常也是一条，现在有 4 条（3 个）。

- `ACT_RU_TASK` 中的 `EXECUTION_ID_` 列，就是 `ACT_RU_EXECUTION` 表中的 `ID_` 列。两者关联，
- `ACT_RU_EXECUTION` 表中的 `PARENT_ID_` 列为空的，就是类似根节点的流程实例。
- 流程实例 ID `PROC_INST_ID_` 在一个流程中是唯一的，而 `EXECUTION_ID_` 可以表示流程实例中的多个流转分支的执行实例。

![image](../assets/flowable/gateway/20261204215816.png)

> 当并行网关的节点都完成后，会自动聚合，并进入下一步，每个分支审批完，`ACT_RU_TASK` 中的对应数据就会被移除。

## 包容网关

包容网关可以看作是排他网关和并行网关的结合体，但是他的用法更接近排他网关，因为包容网关也只允许一个分支是默认流，其他分支都需要条件判断（这一点和排他网关一样），只是这些分支是可以同时并行的。下面是一个类似于入职流程的流程图，稍微复杂一点点

![image](../assets/flowable/gateway/20261213200643.png)

其中，`安排住宿` 和 `职位评估` 在传递匹配条件的值时，是可以和 `背景调查` `开头邮箱` 同时进行的，一块办手续更快嘛。

然后创建流程定义，并发起一个流程实例，然后在发起人节点推进一步就到排他网关的分支和包容网关的分支了

```java
@Test
void completeTask() {
    HashMap<String, Object> variables = new HashMap<>();
    variables.put("needAccommodation", 1);
    variables.put("needPost", 1);

    // 根据 taskId 完成审批
    taskService.complete("a777f092-f6f2-11f1-8896-743af4ddca1a", variables); // taskId
}
```

此时观察 `ACT_RU_TASK` 表，到这个地方就跟并行网关差不多了，各节点同时审批即可。

![image](../assets/flowable/gateway/20261213204608.png)

## 事件网关

TODO
