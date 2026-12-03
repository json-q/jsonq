---
title: Flowable 流程引擎-网关
pubDatetime: 2026-11-27
modDatetime: 2026-12-03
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
